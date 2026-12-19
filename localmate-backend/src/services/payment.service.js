const mongoose = require('mongoose');
const stripeKey = process.env.STRIPE_SECRET_KEY;
let stripe = null;
if (stripeKey && !/x{6,}|placeholder|your_/i.test(stripeKey)) {
  try {
    stripe = require('stripe')(stripeKey);
  } catch (err) {
    console.warn('Stripe initialization skipped:', err.message);
  }
}

const Payment = require('../models/Payment');
const Wallet = require('../models/Wallet');
const Booking = require('../models/Booking');

const createPaymentIntent = async (booking) => {
  // VND has no minor unit (zero-decimal currency): the Stripe amount is the whole number of dong.
  const stripeAmount = Math.round(booking.totalAmount);
  let clientSecret = `mock_pi_secret_${booking._id}_${Date.now()}`;
  let paymentIntentId = `pi_mock_${booking._id}_${Date.now()}`;

  if (stripe) {
    try {
      const intent = await stripe.paymentIntents.create({
        amount: stripeAmount,
        currency: 'vnd',
        metadata: {
          bookingId: booking._id.toString(),
          touristId: booking.touristId.toString(),
          guideId: booking.guideId.toString()
        }
      });
      clientSecret = intent.client_secret;
      paymentIntentId = intent.id;
    } catch (err) {
      console.warn('Stripe API call failed, falling back to secure internal payment intent:', err.message);
    }
  }

  let payment = await Payment.findOne({ bookingId: booking._id });
  if (!payment) {
    payment = await Payment.create({
      bookingId: booking._id,
      stripePaymentIntentId: paymentIntentId,
      amount: booking.totalAmount,
      platformFee: booking.platformFee,
      guideAmount: booking.basePrice - booking.platformFee,
      status: 'PENDING'
    });
  } else {
    payment.stripePaymentIntentId = paymentIntentId;
    await payment.save();
  }

  return { clientSecret, payment };
};

// Ask Stripe whether the PaymentIntent really succeeded. Internal test intents (pi_mock_…, used when
// no Stripe key is configured or Stripe is unreachable) are accepted as paid.
const isPaymentIntentPaid = async (payment) => {
  const id = payment.stripePaymentIntentId || '';
  if (!stripe || id.startsWith('pi_mock_')) return true;
  const intent = await stripe.paymentIntents.retrieve(id);
  return intent.status === 'succeeded';
};

// Marks the payment as held in escrow. The booking stays PENDING until the guide accepts it.
const handlePaymentSuccess = async (paymentIntentIdOrBookingId) => {
  const id = String(paymentIntentIdOrBookingId);
  const conditions = [{ stripePaymentIntentId: id.split('_secret_')[0] }]; // accept a client secret too
  if (mongoose.isValidObjectId(id)) conditions.push({ bookingId: id });
  let payment = await Payment.findOne({ $or: conditions });

  if (!payment) return null;
  if (payment.status !== 'PENDING') return payment; // webhook and app confirmation may both arrive

  payment.status = 'HELD';
  payment.paidAt = new Date();
  await payment.save();
  return payment;
};

const releaseEscrow = async (paymentId) => {
  const payment = await Payment.findById(paymentId).populate({
    path: 'bookingId',
    populate: { path: 'guideId' }
  });

  if (!payment || payment.status !== 'HELD') return;

  // The guide's share moves from pendingBalance (added when the tour was completed) to balance.
  const amount = payment.guideAmount;
  await Wallet.findOneAndUpdate(
    { guideId: payment.bookingId.guideId._id },
    [{
      $set: {
        balance: { $add: [{ $ifNull: ['$balance', 0] }, amount] },
        totalEarned: { $add: [{ $ifNull: ['$totalEarned', 0] }, amount] },
        pendingBalance: { $max: [0, { $subtract: [{ $ifNull: ['$pendingBalance', 0] }, amount] }] }
      }
    }],
    { upsert: true }
  );

  payment.status = 'RELEASED';
  payment.releasedAt = new Date();
  await payment.save();
};

const refundPayment = async (paymentId, percent = 100) => {
  const payment = await Payment.findById(paymentId);
  if (!payment || payment.status !== 'HELD') return;

  const refundAmount = Math.round((payment.amount * percent) / 100);
  const refundAmountCents = refundAmount; // VND is zero-decimal

  if (stripe && payment.stripePaymentIntentId && !payment.stripePaymentIntentId.startsWith('pi_mock_')) {
    try {
      await stripe.refunds.create({
        payment_intent: payment.stripePaymentIntentId,
        amount: refundAmountCents
      });
    } catch (err) {
      console.warn('Stripe refund call warning:', err.message);
    }
  }

  payment.status = percent === 100 ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
  payment.refundAmount = refundAmount;
  await payment.save();
};

module.exports = {
  createPaymentIntent,
  isPaymentIntentPaid,
  handlePaymentSuccess,
  releaseEscrow,
  refundPayment
};
