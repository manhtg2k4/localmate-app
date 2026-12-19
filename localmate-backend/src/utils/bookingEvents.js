const GuideProfile = require('../models/GuideProfile');

// Real-time: tell the tourist AND the guide that a booking changed so their open screens refresh by themselves.
const emitBookingUpdated = async (req, booking) => {
  try {
    const io = req.app.get('io');
    if (!io || !booking) return;
    const guideProfile = await GuideProfile.findById(booking.guideId?._id || booking.guideId).select('userId');
    const touristId = booking.touristId?._id || booking.touristId;
    const payload = { bookingId: String(booking._id), status: booking.status };
    [touristId, guideProfile?.userId].filter(Boolean).forEach((userId) => {
      io.to(`user:${userId}`).emit('booking:updated', payload);
    });
  } catch (err) {
    console.warn('Could not emit booking:updated:', err.message);
  }
};

module.exports = { emitBookingUpdated };
