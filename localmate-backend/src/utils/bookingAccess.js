const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const GuideProfile = require('../models/GuideProfile');

/**
 * Returns { booking, otherUserId } when `userId` is the tourist or the guide of the booking,
 * otherwise null. Used to keep chat limited to the two parties of a booking.
 */
const getBookingParticipant = async (bookingId, userId) => {
  if (!mongoose.isValidObjectId(bookingId)) return null;
  const booking = await Booking.findById(bookingId).select('touristId guideId').lean();
  if (!booking) return null;
  const guide = await GuideProfile.findById(booking.guideId).select('userId').lean();
  const touristUserId = String(booking.touristId);
  const guideUserId = guide ? String(guide.userId) : null;
  const me = String(userId);
  if (me === touristUserId) return { booking, otherUserId: guideUserId };
  if (me === guideUserId) return { booking, otherUserId: touristUserId };
  return null;
};

module.exports = { getBookingParticipant };
