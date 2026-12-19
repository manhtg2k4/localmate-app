/**
 * LocalMate prices, balances and payments are all in Vietnamese dong (VND), stored as whole numbers.
 * Never show "$" anywhere: always format money with formatVND().
 */
export const CURRENCY_CODE = 'VND';
export const CURRENCY_SYMBOL = '₫';

/** Smallest amount a guide may withdraw (200.000 ₫). Keep in sync with the backend (MIN_WITHDRAWAL_VND). */
export const MIN_WITHDRAWAL_VND = 200000;

/** VND has no fractional unit: always round to a whole dong. */
export const roundVND = (amount: number): number => Math.round(Number.isFinite(amount) ? amount : 0);

/** 1250000 -> "1.250.000 ₫" (dot as thousands separator, same in both app languages). */
export function formatVND(amount: number | string | null | undefined): string {
  const n = roundVND(Number(amount ?? 0));
  const sign = n < 0 ? '-' : '';
  return `${sign}${Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ${CURRENCY_SYMBOL}`;
}
