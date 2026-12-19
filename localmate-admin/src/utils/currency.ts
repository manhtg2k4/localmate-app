/** All money in LocalMate is Vietnamese dong (VND), stored as whole numbers. */
export const formatVND = (amount: number | string | null | undefined): string => {
  const n = Math.round(Number(amount ?? 0)) || 0;
  const sign = n < 0 ? '-' : '';
  return `${sign}${Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ₫`;
};

/** Short money for chart axes: 250000 -> "250K", 1500000 -> "1,5 tr", 2000000000 -> "2 tỷ". */
export const formatVNDShort = (amount: number | string | null | undefined): string => {
  const n = Math.round(Number(amount ?? 0)) || 0;
  const trim = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
  if (Math.abs(n) >= 1e9) return `${trim(n / 1e9)} tỷ`;
  if (Math.abs(n) >= 1e6) return `${trim(n / 1e6)} tr`;
  if (Math.abs(n) >= 1e3) return `${trim(n / 1e3)}K`;
  return String(n);
};

const MONTHS_SHORT: Record<string, string> = {
  Jan: 'T1', Feb: 'T2', Mar: 'T3', Apr: 'T4', May: 'T5', Jun: 'T6',
  Jul: 'T7', Aug: 'T8', Sep: 'T9', Oct: 'T10', Nov: 'T11', Dec: 'T12',
};
/** Chart month labels in Vietnamese: "Jan" -> "T1". */
export const formatMonthShort = (month: string): string => MONTHS_SHORT[month] ?? month;
