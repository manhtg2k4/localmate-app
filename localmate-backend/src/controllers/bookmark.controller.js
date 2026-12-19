const mongoose = require('mongoose');
const Bookmark = require('../models/Bookmark');
const Location = require('../models/Location');
const GuideProfile = require('../models/GuideProfile');
const ApiResponse = require('../utils/ApiResponse');

exports.getMyBookmarks = async (req, res, next) => {
  try {
    const { targetType } = req.query;
    const filter = { userId: req.user._id };
    if (targetType) filter.targetType = targetType;

    const bookmarks = await Bookmark.find(filter)
      .sort({ createdAt: -1 }).lean();

    // Attach display fields of the bookmarked location / guide so the client can render them.
    const ids = (type) => bookmarks.filter(b => b.targetType === type).map(b => b.targetId);
    const [locations, guides] = await Promise.all([
      Location.find({ _id: { $in: ids('location') }, isActive: true }).select('name city ratingAvg images category').lean(),
      GuideProfile.find({ _id: { $in: ids('guide') } }).select('userId ratingAvg hourlyRate areas')
        .populate('userId', 'fullName avatarUrl').lean()
    ]);
    const byId = new Map([...locations, ...guides].map(t => [t._id.toString(), t]));

    const data = bookmarks
      .map(b => {
        const t = byId.get(b.targetId.toString());
        if (!t) return null; // target was deleted
        return b.targetType === 'location'
          ? { ...b, name: t.name, city: t.city, ratingAvg: t.ratingAvg, image: t.images?.[0] }
          : { ...b, name: t.userId?.fullName, city: t.areas?.[0], ratingAvg: t.ratingAvg, image: t.userId?.avatarUrl };
      })
      .filter(Boolean);

    return ApiResponse.success(res, data);
  } catch (err) { next(err); }
};

exports.toggle = async (req, res, next) => {
  try {
    const { targetId, targetType } = req.body;
    if (!['location', 'guide'].includes(targetType) || typeof targetId !== 'string' || !mongoose.isValidObjectId(targetId)) {
      return ApiResponse.error(res, 'Validation error', 400);
    }

    const exists = await Bookmark.findOne({
      userId: req.user._id, targetId, targetType
    });

    if (exists) {
      await Bookmark.deleteOne({ _id: exists._id });
      return ApiResponse.success(res, { bookmarked: false }, 'Removed from favorites');
    }

    // Only things that exist can be saved (a guide / location that was removed cannot be favourited).
    const target = targetType === 'location' ? await Location.exists({ _id: targetId, isActive: true }) : await GuideProfile.exists({ _id: targetId });
    if (!target) return ApiResponse.notFound(res, 'Not found');

    const bookmark = await Bookmark.create({
      userId: req.user._id, targetId, targetType
    });
    return ApiResponse.created(res, { bookmarked: true, bookmark }, 'Added to favorites');
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await Bookmark.findOneAndDelete({
      _id: req.params.id, userId: req.user._id
    });
    return ApiResponse.success(res, null, 'Removed from favorites');
  } catch (err) { next(err); }
};
