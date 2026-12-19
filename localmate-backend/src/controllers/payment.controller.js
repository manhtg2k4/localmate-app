const { createPaymentIntent, isPaymentIntentPaid, handlePaymentSuccess } = require('../services/payment.service');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const ApiResponse = require('../utils/ApiResponse');
const { emitBookingUpdated } = require('../utils/bookingEvents');

const stripeKey = process.env.STRIPE_SECRET_KEY;
let stripe = null;
if (stripeKey && !/x{6,}|placeholder|your_/i.test(stripeKey)) {
  try {
    stripe = require('stripe')(stripeKey);
  } catch (e) {}
}

exports.checkout = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    // A booking can be paid while it waits for the guide or after the guide has accepted it.
    const booking = await Booking.findOne({
      _id: bookingId,
      touristId: req.user._id,
      status: { $in: ['PENDING', 'CONFIRMED'] }
    });

    if (!booking) return ApiResponse.notFound(res, 'Booking not found or no longer payable');
    const existing = await Payment.findOne({ bookingId: booking._id });
    if (existing && existing.status !== 'PENDING') {
      return ApiResponse.error(res, 'This booking has already been paid', 409);
    }

    const { clientSecret, payment } = await createPaymentIntent(booking);
    return ApiResponse.success(res, {
      clientSecret,
      paymentId: payment._id,
      amount: booking.totalAmount,
      currency: 'vnd'
    });
  } catch (err) { next(err); }
};

exports.confirm = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findOne({
      _id: bookingId,
      touristId: req.user._id
    });

    if (!booking) return ApiResponse.notFound(res, 'Booking not found');

    // Look the payment up by the booking we just verified belongs to this tourist, and check with
    // Stripe that it was really paid before holding it in escrow.
    const pending = await Payment.findOne({ bookingId: booking._id });
    if (!pending) return ApiResponse.notFound(res, 'Payment not found for this booking');
    if (!(await isPaymentIntentPaid(pending))) {
      return ApiResponse.error(res, 'Payment has not been completed', 402);
    }
    const payment = await handlePaymentSuccess(booking._id.toString());
    await emitBookingUpdated(req, booking);
    return ApiResponse.success(res, { booking, payment }, 'Payment confirmed successfully');
  } catch (err) { next(err); }
};

exports.webhook = async (req, res) => {
  if (!stripe) return res.json({ received: true, mock: true });

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).json({ error: `Webhook error: ${err.message}` });
  }

  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentSuccess(event.data.object.id);
      break;
    case 'payment_intent.payment_failed':
      console.log('Payment failed:', event.data.object.id);
      break;
  }

  res.json({ received: true });
};

exports.getHistory = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ touristId: req.user._id })
      .select('_id totalAmount status bookingDate createdAt');

    const payments = await Payment.find({
      bookingId: { $in: bookings.map(b => b._id) }
    }).populate('bookingId', 'bookingDate totalAmount status').lean();

    return ApiResponse.success(res, payments);
  } catch (err) { next(err); }
};
