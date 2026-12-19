const User = require('../models/User');
const GuideProfile = require('../models/GuideProfile');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Location = require('../models/Location');
const Wallet = require('../models/Wallet');
const WithdrawalRequest = require('../models/WithdrawalRequest');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, escapeRegex } = require('../utils/helpers');

// Guides waiting for review: not approved, documents submitted, not already rejected.
const PENDING_REVIEW = { isApproved: false, 'idCardImages.0': { $exists: true }, rejectionReason: { $in: [null, ''] } };

exports.getDashboard = async (req, res, next) => {
  try {
    const [totalUsers, totalGuides, totalBookings, pendingGuides,
           completedBookings, totalRevenue] = await Promise.all([
      User.countDocuments({ deletedAt: null }),
      GuideProfile.countDocuments({ isApproved: true }),
      Booking.countDocuments(),
      GuideProfile.countDocuments(PENDING_REVIEW),
      Booking.countDocuments({ status: 'COMPLETED' }),
      Booking.aggregate([
        { $match: { status: 'COMPLETED' } },
        { $group: { _id: null, total: { $sum: '$platformFee' } } }
      ])
    ]);

    return ApiResponse.success(res, {
      totalUsers, totalGuides, totalBookings,
      pendingGuides, completedBookings,
      totalRevenue: totalRevenue[0]?.total || 0
    });
  } catch (err) { next(err); }
};

exports.getPendingGuides = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [guides, total] = await Promise.all([
      GuideProfile.find(PENDING_REVIEW)
        .populate('userId', 'fullName email avatarUrl nationality phone createdAt')
        .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      GuideProfile.countDocuments(PENDING_REVIEW)
    ]);
    return ApiResponse.paginate(res, guides, total, page, limit);
  } catch (err) { next(err); }
};

exports.approveGuide = async (req, res, next) => {
  try {
    const { approve, reason } = req.body;
    if (typeof approve !== 'boolean') return ApiResponse.error(res, 'approve must be true or false', 400);
    if (!approve && !String(reason ?? '').trim()) return ApiResponse.error(res, 'A reason is required to reject an application', 400);
    const guide = await GuideProfile.findById(req.params.id).populate('userId');
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');

    guide.isApproved = approve;
    if (approve) {
      guide.approvedAt = new Date();
      guide.rejectionReason = undefined;
      // Ensure wallet exists
      let wallet = await Wallet.findOne({ guideId: guide._id });
      if (!wallet) await Wallet.create({ guideId: guide._id, balance: 0, totalEarned: 0 });
    } else {
      guide.rejectionReason = reason;
    }
    await guide.save();

    const { notifyUser } = require('../services/notification.service');
    if (guide.userId) {
      await notifyUser(
        guide.userId,
        approve ? 'Guide Application Approved! 🎉' : 'Guide Application Rejected',
        approve
          ? 'Congratulations! You can now receive bookings on LocalMate.'
          : `Your application was rejected: ${reason || 'Incomplete profile'}`,
        'system'
      );
    }

    // Real-time: the guide's open "waiting for approval" screen refreshes by itself.
    const io = req.app.get('io');
    if (guide.userId) io?.to(`user:${guide.userId._id || guide.userId}`).emit('guide:reviewed', { approved: Boolean(approve) });

    return ApiResponse.success(res, guide, approve ? 'Guide approved' : 'Guide rejected');
  } catch (err) { next(err); }
};

exports.getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { role, search } = req.query;

    const filter = { deletedAt: null };
    if (role) filter.role = role.toUpperCase();
    if (search) filter.$or = [
      { fullName: new RegExp(escapeRegex(search), 'i') },
      { email: new RegExp(escapeRegex(search), 'i') }
    ];

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter)
    ]);
    return ApiResponse.paginate(res, users, total, page, limit);
  } catch (err) { next(err); }
};

exports.blockUser = async (req, res, next) => {
  try {
    if (req.user && req.params.id === req.user._id.toString()) {
      return ApiResponse.error(res, 'Cannot block your own admin account', 400);
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: true },
      { new: true }
    );
    if (!user) return ApiResponse.notFound(res, 'User not found');
    // Real-time: a blocked user is signed out of the app immediately.
    req.app.get('io')?.to(`user:${user._id}`).emit('account:blocked');
    return ApiResponse.success(res, null, 'User blocked');
  } catch (err) { next(err); }
};

exports.unblockUser = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { isBlocked: false });
    return ApiResponse.success(res, null, 'User unblocked');
  } catch (err) { next(err); }
};

exports.getAllBookings = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status.toUpperCase();

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('touristId', 'fullName email phone')
        .populate({ path: 'guideId', populate: { path: 'userId', select: 'fullName email phone' } })
        .populate('locationId', 'name city district')
        .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Booking.countDocuments(filter)
    ]);
    return ApiResponse.paginate(res, bookings, total, page, limit);
  } catch (err) { next(err); }
};

exports.hideReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, {
      isHidden: true, hiddenReason: req.body.reason
    });
    if (!review) return ApiResponse.notFound(res, 'Review not found');

    // A hidden review no longer counts towards the guide's rating.
    const stats = await Review.aggregate([
      { $match: { guideId: review.guideId, isHidden: false } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    await GuideProfile.findByIdAndUpdate(review.guideId, {
      ratingAvg: stats.length ? parseFloat(stats[0].avg.toFixed(2)) : 0,
      totalReviews: stats.length ? stats[0].count : 0
    });
    return ApiResponse.success(res, null, 'Review hidden');
  } catch (err) { next(err); }
};

// Location CRUD for Admin
exports.createLocation = async (req, res, next) => {
  try {
    const { name, description, category, address, city, district, priceRange, tags, images, coordinates } = req.body;
    const location = await Location.create({
      name,
      description,
      category,
      address,
      city,
      district,
      priceRange,
      tags: typeof tags === 'string' ? tags.split(',').map(t => t.trim()).filter(Boolean) : (tags || []),
      images: images || [],
      coordinates: coordinates || { type: 'Point', coordinates: [105.8542, 21.0285] }
    });
    return ApiResponse.created(res, location, 'Location created successfully');
  } catch (err) { next(err); }
};

exports.updateLocation = async (req, res, next) => {
  try {
    const { name, description, category, address, city, district, priceRange, tags, images, isActive } = req.body;
    const updateData = { name, description, category, address, city, district, priceRange, isActive };
    if (tags !== undefined) {
      updateData.tags = typeof tags === 'string' ? tags.split(',').map(t => t.trim()).filter(Boolean) : tags;
    }
    if (images !== undefined) updateData.images = images;

    const location = await Location.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    if (!location) return ApiResponse.notFound(res, 'Location not found');
    return ApiResponse.success(res, location, 'Location updated successfully');
  } catch (err) { next(err); }
};

exports.deleteLocation = async (req, res, next) => {
  try {
    const location = await Location.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!location) return ApiResponse.notFound(res, 'Location not found');
    return ApiResponse.success(res, location, 'Location deactivated');
  } catch (err) { next(err); }
};

// Financial Reports and Aggregations
exports.getReports = async (req, res, next) => {
  try {
    const [monthlyAgg, categoryAgg, overallAgg] = await Promise.all([
      Booking.aggregate([
        { $match: { status: { $in: ['COMPLETED', 'CONFIRMED'] } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$bookingDate" } },
            revenue: { $sum: "$totalAmount" },
            commission: { $sum: "$platformFee" },
            bookings: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Booking.aggregate([
        {
          $lookup: {
            from: 'locations',
            localField: 'locationId',
            foreignField: '_id',
            as: 'loc'
          }
        },
        { $unwind: { path: '$loc', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$loc.category', 'CULTURE'] },
            count: { $sum: 1 }
          }
        }
      ]),
      Booking.aggregate([
        { $match: { status: 'COMPLETED' } },
        {
          $group: {
            _id: null,
            totalGross: { $sum: '$totalAmount' },
            totalCommission: { $sum: '$platformFee' },
            avgOrderValue: { $avg: '$totalAmount' },
            totalCount: { $sum: 1 }
          }
        }
      ])
    ]);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthly = monthlyAgg.map(item => {
      const parts = item._id.split('-');
      const monthIndex = parseInt(parts[1], 10) - 1;
      return {
        month: months[monthIndex] || item._id,
        revenue: Math.round(item.revenue),
        commission: Math.round(item.commission),
        bookings: item.bookings
      };
    });

    const categoryNames = {
      CULTURE: 'Văn hoá & Lịch sử',
      FOOD: 'Ẩm thực',
      NATURE: 'Thiên nhiên & Cảnh quan',
      SHOPPING: 'Mua sắm & Địa phương',
      ENTERTAINMENT: 'Giải trí',
      RELIGIOUS: 'Tâm linh & Đền chùa'
    };

    const formattedCategory = categoryAgg.map(cat => ({
      name: categoryNames[cat._id] || cat._id,
      value: cat.count
    }));

    return ApiResponse.success(res, {
      monthlyData: formattedMonthly,
      categoryData: formattedCategory,
      summary: {
        totalGross: overallAgg[0]?.totalGross || 0,
        totalCommission: overallAgg[0]?.totalCommission || 0,
        avgOrderValue: overallAgg[0]?.avgOrderValue || 0,
        totalCount: overallAgg[0]?.totalCount || 0
      }
    });
  } catch (err) { next(err); }
};

// Withdrawal Management for Admin
exports.getWithdrawals = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status.toLowerCase();

    const [withdrawals, total] = await Promise.all([
      WithdrawalRequest.find(filter)
        .populate({ path: 'guideId', populate: { path: 'userId', select: 'fullName email phone avatarUrl' } })
        .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      WithdrawalRequest.countDocuments(filter)
    ]);

    return ApiResponse.paginate(res, withdrawals, total, page, limit);
  } catch (err) { next(err); }
};

exports.handleWithdrawal = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;
    if (!['processing', 'completed', 'rejected'].includes(status)) {
      return ApiResponse.error(res, 'Invalid withdrawal status', 400);
    }
    const exists = await WithdrawalRequest.findById(req.params.id);
    if (!exists) return ApiResponse.notFound(res, 'Withdrawal request not found');

    // Only one admin action can move a request out of pending/processing, so a rejection is refunded exactly once.
    const withdrawal = await WithdrawalRequest.findOneAndUpdate(
      { _id: req.params.id, status: { $in: ['pending', 'processing'] } },
      { $set: { status, adminNote, processedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!withdrawal) {
      return ApiResponse.error(res, `Withdrawal is already ${exists.status}`, 400);
    }

    // If rejected, refund the amount back to Guide's wallet
    if (status === 'rejected') {
      await Wallet.updateOne({ guideId: withdrawal.guideId }, { $inc: { balance: withdrawal.amount } });
    }

    // Real-time: tell the guide that the request was paid / rejected (and the refund, if any) so the wallet refreshes.
    try {
      const guideProfile = await GuideProfile.findById(withdrawal.guideId).select('userId');
      if (guideProfile?.userId) {
        req.app.get('io')?.to(`user:${guideProfile.userId}`).emit('wallet:updated', { withdrawalId: String(withdrawal._id), status });
      }
    } catch (err) {
      console.warn('Could not emit wallet:updated:', err.message);
    }

    return ApiResponse.success(res, withdrawal, `Withdrawal request marked as ${status}`);
  } catch (err) { next(err); }
};
