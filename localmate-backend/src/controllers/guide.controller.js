const GuideProfile = require('../models/GuideProfile');
const User = require('../models/User');
const { uploadImage } = require('../config/cloudinary');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, escapeRegex, parseCalendarDay } = require('../utils/helpers');

exports.list = async (req, res, next) => {
  try {
    const { city, language, minRating, maxRate, sortBy } = req.query;
    const { page, limit, skip } = getPagination(req.query);

    const filter = { isApproved: true };
    if (city) filter.areas = { $in: [new RegExp(escapeRegex(city), 'i')] };
    if (language) filter.languages = { $in: [new RegExp(escapeRegex(language), 'i')] };
    if (minRating) filter.ratingAvg = { $gte: parseFloat(minRating) };
    if (maxRate) filter.hourlyRate = { $lte: parseFloat(maxRate) };

    const sort = {};
    if (sortBy === 'price') sort.hourlyRate = 1;
    else if (sortBy === 'tours') sort.totalTours = -1;
    else sort.ratingAvg = -1;

    const [guides, total] = await Promise.all([
      GuideProfile.find(filter)
        .populate('userId', 'fullName avatarUrl email nationality')
        .sort(sort).skip(skip).limit(limit).lean(),
      GuideProfile.countDocuments(filter)
    ]);

    return ApiResponse.paginate(res, guides, total, page, limit);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findById(req.params.id)
      .populate('userId', 'fullName avatarUrl email nationality')
      .lean();
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');
    return ApiResponse.success(res, guide);
  } catch (err) { next(err); }
};

exports.getMyProfile = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findOne({ userId: req.user._id })
      .populate('userId', 'fullName avatarUrl email nationality')
      .lean();
    if (!guide) return ApiResponse.notFound(res, 'Guide profile not found');
    return ApiResponse.success(res, guide);
  } catch (err) { next(err); }
};

exports.updateMyProfile = async (req, res, next) => {
  try {
    const { bio, languages, hourlyRate, dailyRate, areas, yearsExperience } = req.body;
    const guide = await GuideProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { bio, languages, hourlyRate, dailyRate, areas, yearsExperience } },
      { new: true, runValidators: true }
    );
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');
    return ApiResponse.success(res, guide, 'Profile updated');
  } catch (err) { next(err); }
};

exports.registerAsGuide = async (req, res, next) => {
  try {
    const existing = await GuideProfile.findOne({ userId: req.user._id });
    if (!existing) return ApiResponse.error(res, 'Guide profile not found', 404);

    // Multipart forms send arrays as JSON text or comma-separated values.
    const toList = (v) => {
      if (Array.isArray(v)) return v;
      if (!v) return undefined;
      try { const parsed = JSON.parse(v); if (Array.isArray(parsed)) return parsed; } catch { /* plain text */ }
      return String(v).split(',').map(s => s.trim()).filter(Boolean);
    };
    const { bio, hourlyRate, dailyRate, yearsExperience } = req.body;
    const languages = toList(req.body.languages);
    const areas = toList(req.body.areas);

    // Rates must be real, non-negative numbers when given.
    for (const value of [hourlyRate, dailyRate, yearsExperience]) {
      if (value !== undefined && value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
        return ApiResponse.error(res, 'Rates and years of experience must be numbers of zero or more', 400);
      }
    }

    if (!req.files?.length && !existing.idCardImages?.length) {
      return ApiResponse.error(res, 'Please upload at least one identity document', 400);
    }
    const base = `${req.protocol}://${req.get('host')}`;
    const uploaded = await Promise.all(
      (req.files || []).map(f => uploadImage(f.path, 'localmate/guide-documents', base))
    );

    const update = { bio, languages, hourlyRate, dailyRate, areas, yearsExperience };
    Object.keys(update).forEach(k => update[k] === undefined && delete update[k]);
    const ops = { $set: update };
    if (uploaded.length) {
      update.idCardImages = uploaded;
      ops.$unset = { rejectionReason: 1 }; // a new submission clears the previous rejection
    }

    const guide = await GuideProfile.findOneAndUpdate({ userId: req.user._id }, ops, { new: true });

    return ApiResponse.success(res, guide, 'Registration submitted for approval');
  } catch (err) { next(err); }
};

exports.getSchedule = async (req, res, next) => {
  try {
    const GuideSchedule = require('../models/GuideSchedule');
    const guide = await GuideProfile.findById(req.params.id);
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');

    // Schedules are stored at 00:00 UTC of their day: query the whole month in UTC (first day inclusive, next month exclusive)
    // so the last day of the month is not cut off by the server's time zone.
    const { month, year } = req.query;
    const now = new Date();
    const y = parseInt(year, 10) || now.getUTCFullYear();
    const m = (parseInt(month, 10) || now.getUTCMonth() + 1) - 1;
    const startDate = new Date(Date.UTC(y, m, 1));
    const endDate = new Date(Date.UTC(y, m + 1, 1));

    const schedules = await GuideSchedule.find({
      guideId: guide._id,
      date: { $gte: startDate, $lt: endDate }
    }).lean();

    return ApiResponse.success(res, schedules);
  } catch (err) { next(err); }
};

exports.updateSchedule = async (req, res, next) => {
  try {
    const GuideSchedule = require('../models/GuideSchedule');
    const guide = await GuideProfile.findOne({ userId: req.user._id });
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');

    const { date, slots } = req.body;
    // One record per guide per day, stored at 00:00 UTC of that day ("YYYY-MM-DD").
    const day = parseCalendarDay(date);
    if (!day) return ApiResponse.error(res, 'Invalid date', 400);
    if (!Array.isArray(slots)) return ApiResponse.error(res, 'slots must be an array', 400);
    const nextDay = new Date(day.getTime() + 24 * 60 * 60 * 1000);
    await GuideSchedule.deleteMany({ guideId: guide._id, date: { $gte: day, $lt: nextDay, $ne: day } });

    const schedule = await GuideSchedule.findOneAndUpdate(
      { guideId: guide._id, date: day },
      { $set: { slots } },
      { upsert: true, new: true }
    );

    return ApiResponse.success(res, schedule, 'Schedule updated');
  } catch (err) { next(err); }
};
