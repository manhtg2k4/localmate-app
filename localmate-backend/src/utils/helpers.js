const jwt = require('jsonwebtoken');

const generateTokens = (userId, role) => {
  const accessToken = jwt.sign(
    { userId, role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '1h' }
  );
  const refreshToken = jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );
  return { accessToken, refreshToken };
};

// All money is Vietnamese dong (VND), stored as whole numbers.
// The platform commission (default 25%) is INCLUDED in the price the tourist pays:
//   totalAmount = basePrice (the listed price), platformFee = commission share, guide earns basePrice - platformFee.
const PLATFORM_FEE_PERCENT = Number(process.env.PLATFORM_FEE_PERCENT) || 25;
const MIN_WITHDRAWAL_VND = 200000;

const calculateBookingPrice = (guide, startTime, endTime, type) => {
  let basePrice, totalHours;

  if (type === 'DAILY') {
    basePrice = guide.dailyRate;
    totalHours = 8;
  } else {
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    totalHours = (endH * 60 + endM - startH * 60 - startM) / 60;
    if (!(totalHours >= 2)) throw new Error('Minimum booking is 2 hours'); // also rejects NaN (blank / malformed times)
    basePrice = guide.hourlyRate * totalHours;
  }

  basePrice = Math.round(basePrice);
  const platformFee = Math.round(basePrice * PLATFORM_FEE_PERCENT / 100);
  const totalAmount = basePrice;

  return { basePrice, platformFee, totalAmount, totalHours };
};

// Escape user input so it is matched as plain text inside a regular expression.
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Parses "YYYY-MM-DD" strictly: a day that does not exist (2026-02-30, 2026-13-45) is invalid instead of rolling over to another date.
const parseCalendarDay = (value) => {
  const text = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text ? null : date;
};

const getPagination = (query) => {
  const page = parseInt(query.page) || 1;
  const limit = parseInt(query.limit) || 10;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

module.exports = { generateTokens, calculateBookingPrice, getPagination, escapeRegex, parseCalendarDay, PLATFORM_FEE_PERCENT, MIN_WITHDRAWAL_VND };
