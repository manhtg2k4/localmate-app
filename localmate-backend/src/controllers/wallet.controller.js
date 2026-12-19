const Wallet = require('../models/Wallet');
const WithdrawalRequest = require('../models/WithdrawalRequest');
const GuideProfile = require('../models/GuideProfile');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, MIN_WITHDRAWAL_VND } = require('../utils/helpers');

exports.getMyWallet = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findOne({ userId: req.user._id });
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');

    let wallet = await Wallet.findOne({ guideId: guide._id });
    if (!wallet) wallet = await Wallet.create({ guideId: guide._id });

    return ApiResponse.success(res, wallet);
  } catch (err) { next(err); }
};

exports.requestWithdrawal = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findOne({ userId: req.user._id });
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');

    const { bankName, accountNumber, accountHolder } = req.body;
    const rawAmount = req.body.amount;
    // Only a number or a numeric string, in whole dong (an array, null, "" or 200000.5 are rejected).
    const amount = (typeof rawAmount === 'number' || (typeof rawAmount === 'string' && rawAmount.trim() !== '')) ? Number(rawAmount) : NaN;
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(amount)) {
      return ApiResponse.error(res, 'Amount must be a positive number', 400);
    }
    const blank = (v) => v === undefined || v === null || String(v).trim() === '';
    if (blank(bankName) || blank(accountNumber) || blank(accountHolder)) {
      return ApiResponse.error(res, 'Bank details are required', 400);
    }
    if (amount < MIN_WITHDRAWAL_VND) {
      return ApiResponse.error(res, `Minimum withdrawal amount is ${MIN_WITHDRAWAL_VND} VND`, 400);
    }

    // Deduct and check the balance in ONE atomic step so parallel requests cannot spend the same money twice.
    const wallet = await Wallet.findOneAndUpdate(
      { guideId: guide._id, balance: { $gte: amount } },
      { $inc: { balance: -amount } },
      { new: true }
    );
    if (!wallet) {
      const exists = await Wallet.exists({ guideId: guide._id });
      return exists
        ? ApiResponse.error(res, 'Insufficient balance', 400)
        : ApiResponse.error(res, 'Wallet not found', 404);
    }

    try {
      const withdrawal = await WithdrawalRequest.create({
        guideId: guide._id, amount, bankName, accountNumber, accountHolder
      });
      return ApiResponse.created(res, withdrawal, 'Withdrawal request submitted');
    } catch (createErr) {
      // Put the money back if the request could not be recorded.
      await Wallet.updateOne({ guideId: guide._id }, { $inc: { balance: amount } });
      throw createErr;
    }
  } catch (err) { next(err); }
};

exports.getTransactions = async (req, res, next) => {
  try {
    const guide = await GuideProfile.findOne({ userId: req.user._id });
    if (!guide) return ApiResponse.notFound(res, 'Guide not found');

    const { page, limit, skip } = getPagination(req.query);

    const [withdrawals, total] = await Promise.all([
      WithdrawalRequest.find({ guideId: guide._id })
        .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      WithdrawalRequest.countDocuments({ guideId: guide._id })
    ]);

    return ApiResponse.paginate(res, withdrawals, total, page, limit);
  } catch (err) { next(err); }
};
