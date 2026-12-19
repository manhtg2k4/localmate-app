const Booking = require('../models/Booking');
const GuideProfile = require('../models/GuideProfile');
const User = require('../models/User');
const { calculateBookingPrice, getPagination, parseCalendarDay } = require('../utils/helpers');
const { notifyUser } = require('../services/notification.service');
const { refundPayment } = require('../services/payment.service');
const ApiResponse = require('../utils/ApiResponse');
const { emitBookingUpdated } = require('../utils/bookingEvents');

// ---- Scheduling conflicts -------------------------------------------------------------------
// A guide cannot run two tours at the same time. Only CONFIRMED / ACTIVE bookings block a slot:
// PENDING requests may overlap, because the guide picks which one to accept.
const toMinutes = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
// A DAILY booking occupies the whole day.
const timeWindow = (b) => (b.type === 'DAILY' ? [0, 24 * 60] : [toMinutes(b.startTime), toMinutes(b.endTime)]);

const findScheduleConflict = async ({ guideId, bookingDate, type, startTime, endTime, excludeId }) => {
  const dayStart = new Date(bookingDate);
  dayStart.setUTCHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const filter = { guideId, status: { $in: ['CONFIRMED', 'ACTIVE'] }, bookingDate: { $gte: dayStart, $lt: dayEnd } };
  if (excludeId) filter._id = { $ne: excludeId };
  const others = await Booking.find(filter).select('type startTime endTime');
  const [start, end] = timeWindow({ type, startTime, endTime });
  return others.find((o) => { const [os, oe] = timeWindow(o); return start < oe && os < end; });
};

exports.create = async (req, res, next) => {
  try {
    const { guideId, locationId, bookingDate, startTime, endTime, type, specialRequests } = req.body;

    const guide = await GuideProfile.findById(guideId).populate('userId');
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');
    if (!guide.isApproved) return ApiResponse.error(res, 'Guide not approved', 400);

    // A tour cannot start before today (the date is a calendar day, stored at 00:00 UTC).
    // A plain calendar day (what the app sends) must really exist; other date formats keep the normal Date parsing.
    const isPlainDay = typeof bookingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(bookingDate);
    const requested = isPlainDay ? (parseCalendarDay(bookingDate) || new Date(NaN)) : new Date(bookingDate);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (Number.isNaN(requested.getTime()) || requested < today) {
      return ApiResponse.error(res, 'Booking date cannot be in the past', 400);
    }

    let pricing;
    try {
      pricing = calculateBookingPrice(guide, startTime, endTime, type);
    } catch (e) {
      return ApiResponse.error(res, e.message, 400);
    }

    const conflict = await findScheduleConflict({ guideId, bookingDate, type, startTime, endTime });
    if (conflict) {
      return ApiResponse.error(res, 'This guide is already booked for that time. Please choose another slot.', 409);
    }

    const booking = await Booking.create({
      touristId: req.user._id,
      guideId,
      locationId,
      bookingDate: new Date(bookingDate),
      startTime, endTime, type,
      ...pricing,
      specialRequests,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 min
    });

    await booking.populate([
      { path: 'touristId', select: 'fullName avatarUrl' },
      { path: 'guideId', populate: { path: 'userId', select: 'fullName avatarUrl fcmToken' } },
      { path: 'locationId', select: 'name city' }
    ]);

    // Notify guide
    if (guide.userId?.fcmToken) {
      await notifyUser(
        guide.userId,
        'New Booking Request! 🎉',
        `${req.user.fullName} wants to book you on ${bookingDate}`,
        'booking_new',
        { bookingId: booking._id.toString() }
      );
    }

    // Emit socket event
    const io = req.app.get('io');
    io?.to(`user:${guide.userId._id}`).emit('booking:new', booking);

    return ApiResponse.created(res, booking, 'Booking created');
  } catch (err) { next(err); }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    const { page, limit, skip } = getPagination(req.query);

    const filter = { touristId: req.user._id };
    if (status) filter.status = status.toUpperCase();

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('guideId', 'userId hourlyRate dailyRate ratingAvg')
        .populate({ path: 'guideId', populate: { path: 'userId', select: 'fullName avatarUrl' } })
        .populate('locationId', 'name city images')
        .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Booking.countDocuments(filter)
    ]);

    return ApiResponse.paginate(res, bookings, total, page, limit);
  } catch (err) { next(err); }
};

exports.getGuideBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    const { page, limit, skip } = getPagination(req.query);

    const guide = await GuideProfile.findOne({ userId: req.user._id });
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');

    const filter = { guideId: guide._id };
    if (status) filter.status = status.toUpperCase();

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('touristId', 'fullName avatarUrl nationality')
        .populate('locationId', 'name city coordinates')
        .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Booking.countDocuments(filter)
    ]);

    return ApiResponse.paginate(res, bookings, total, page, limit);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('touristId', 'fullName avatarUrl nationality phone')
      .populate({ path: 'guideId', populate: { path: 'userId', select: 'fullName avatarUrl' } })
      .populate('locationId', 'name city address images coordinates')
      .lean();

    if (!booking) return ApiResponse.notFound(res, 'Booking not found');

    // A booking (it carries the tourist's phone number) is only visible to its two parties and admins.
    const isTourist = String(booking.touristId?._id) === String(req.user._id);
    const isGuide = String(booking.guideId?.userId?._id) === String(req.user._id);
    if (!isTourist && !isGuide && req.user.role !== 'ADMIN') {
      return ApiResponse.forbidden(res, 'You are not allowed to view this booking');
    }

    // Lets the app tell an unpaid PENDING booking (needs "Pay now") from a paid one waiting for the guide.
    const Payment = require('../models/Payment');
    const payment = await Payment.findOne({ bookingId: booking._id }).select('status').lean();
    booking.paymentStatus = payment?.status || 'UNPAID';

    return ApiResponse.success(res, booking);
  } catch (err) { next(err); }
};

exports.confirm = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findOne({ userId: req.user._id });
    const pending = await Booking.findOne({ _id: req.params.id, guideId: guide?._id, status: 'PENDING' });
    if (!pending) return ApiResponse.notFound(res, 'Booking not found');

    // Accepting this request must not double-book the guide.
    const conflict = await findScheduleConflict({
      guideId: pending.guideId, bookingDate: pending.bookingDate, type: pending.type,
      startTime: pending.startTime, endTime: pending.endTime, excludeId: pending._id
    });
    if (conflict) {
      return ApiResponse.error(res, 'You already have a confirmed tour at this time.', 409);
    }

    // Single conditional update: concurrent confirms cannot both pass the PENDING check.
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, guideId: guide?._id, status: 'PENDING' },
      { $set: { status: 'CONFIRMED' } },
      { new: true }
    ).populate('touristId');

    if (!booking) return ApiResponse.notFound(res, 'Booking not found');

    await notifyUser(
      booking.touristId,
      'Booking Confirmed! ✅',
      'Your guide has accepted your booking',
      'booking_confirmed',
      { bookingId: booking._id.toString() }
    );

    const io = req.app.get('io');
    io?.to(`user:${booking.touristId._id}`).emit('booking:confirmed', booking);

    await emitBookingUpdated(req, booking);
    return ApiResponse.success(res, booking, 'Booking confirmed');
  } catch (err) { next(err); }
};

exports.reject = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findOne({ userId: req.user._id });
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, guideId: guide?._id, status: 'PENDING' },
      { $set: { status: 'REJECTED', cancelReason: req.body.reason || 'Guide rejected the booking' } },
      { new: true }
    ).populate('touristId');

    if (!booking) return ApiResponse.notFound(res, 'Booking not found');

    // Refund tourist
    const Payment = require('../models/Payment');
    const payment = await Payment.findOne({ bookingId: booking._id });
    if (payment?.status === 'HELD') await refundPayment(payment._id, 100);

    await notifyUser(
      booking.touristId,
      'Booking Rejected',
      `Your guide rejected the booking: ${booking.cancelReason}`,
      'booking_rejected',
      { bookingId: booking._id.toString() }
    );

    await emitBookingUpdated(req, booking);
    return ApiResponse.success(res, booking, 'Booking rejected');
  } catch (err) { next(err); }
};

exports.cancel = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return ApiResponse.notFound(res, 'Booking not found');

    // Only the tourist who made the booking, the guide who was booked, or an admin may cancel it.
    const guideProfile = await GuideProfile.findById(booking.guideId).select('userId');
    const isTourist = booking.touristId.equals(req.user._id);
    const isGuide = Boolean(guideProfile?.userId?.equals(req.user._id));
    if (!isTourist && !isGuide && req.user.role !== 'ADMIN') {
      return ApiResponse.forbidden(res, 'You are not allowed to cancel this booking');
    }

    const cancelableStatuses = ['PENDING', 'CONFIRMED'];
    if (!cancelableStatuses.includes(booking.status)) {
      return ApiResponse.error(res, 'Cannot cancel this booking', 400);
    }

    // Refund policy
    const now = new Date();
    const bookingDate = new Date(booking.bookingDate);
    const hoursUntil = (bookingDate - now) / (1000 * 60 * 60);

    let refundPercent = 0;
    if (hoursUntil > 24) refundPercent = 100;
    else if (hoursUntil > 12) refundPercent = 50;
    // The tourist is never penalised when the GUIDE (or an admin) cancels: full refund at any time.
    if (!isTourist) refundPercent = 100;

    // Conditional update so a concurrent confirm/cancel cannot both succeed.
    const cancelled = await Booking.findOneAndUpdate(
      { _id: booking._id, status: { $in: cancelableStatuses } },
      { $set: { status: 'CANCELLED', cancelledBy: req.user._id, cancelReason: req.body.reason } },
      { new: true }
    );
    if (!cancelled) return ApiResponse.error(res, 'Cannot cancel this booking', 400);

    if (refundPercent > 0) {
      const Payment = require('../models/Payment');
      const payment = await Payment.findOne({ bookingId: cancelled._id });
      if (payment?.status === 'HELD') await refundPayment(payment._id, refundPercent);
    }

    await emitBookingUpdated(req, cancelled);
    return ApiResponse.success(res, { booking: cancelled, refundPercent }, 'Booking cancelled');
  } catch (err) { next(err); }
};

exports.complete = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findOne({ userId: req.user._id });
    // Conditional update: completing twice must not credit the wallet twice.
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, guideId: guide?._id, status: 'CONFIRMED' },
      { $set: { status: 'COMPLETED', completedAt: new Date() } },
      { new: true }
    );

    if (!booking) return ApiResponse.notFound(res, 'Booking not found');

    // Increment Guide totalTours
    await GuideProfile.findByIdAndUpdate(guide._id, {
      $inc: { totalTours: 1 }
    });

    // The guide's share of a paid booking waits in pendingBalance; the escrow job
    // (jobs/booking.job.js) moves it to the spendable balance 48 hours after completion.
    const Payment = require('../models/Payment');
    const Wallet = require('../models/Wallet');
    const payment = await Payment.findOne({ bookingId: booking._id, status: 'HELD' });
    if (payment) {
      await Wallet.findOneAndUpdate(
        { guideId: guide._id },
        { $inc: { pendingBalance: payment.guideAmount } },
        { upsert: true }
      );
    }

    await emitBookingUpdated(req, booking);
    return ApiResponse.success(res, booking, payment
      ? 'Booking completed; earnings will be released after 48 hours'
      : 'Booking completed');
  } catch (err) { next(err); }
};
