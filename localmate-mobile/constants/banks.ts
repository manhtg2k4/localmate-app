/**
 * Banks in Vietnam shown as suggestions on the withdrawal form (most used first).
 * `aliases` lets the guide find a bank by its code or former name. This is a convenience list, not a
 * whitelist: any bank name can still be typed.
 */
export interface BankSuggestion {
  name: string;
  aliases?: string[];
}

export const VIETNAM_BANKS: BankSuggestion[] = [
  { name: 'Vietcombank', aliases: ['VCB', 'Ngoại thương'] },
  { name: 'VietinBank', aliases: ['CTG', 'Công thương'] },
  { name: 'BIDV', aliases: ['Đầu tư và Phát triển'] },
  { name: 'Agribank', aliases: ['Nông nghiệp'] },
  { name: 'Techcombank', aliases: ['TCB', 'Kỹ thương'] },
  { name: 'MB Bank', aliases: ['MBB', 'Quân đội', 'MB'] },
  { name: 'ACB', aliases: ['Á Châu'] },
  { name: 'VPBank', aliases: ['VPB', 'Việt Nam Thịnh Vượng'] },
  { name: 'TPBank', aliases: ['TPB', 'Tiên Phong'] },
  { name: 'Sacombank', aliases: ['STB', 'Sài Gòn Thương Tín'] },
  { name: 'HDBank', aliases: ['HDB', 'Phát triển TP.HCM'] },
  { name: 'VIB', aliases: ['Quốc tế'] },
  { name: 'SHB', aliases: ['Sài Gòn - Hà Nội'] },
  { name: 'OCB', aliases: ['Phương Đông'] },
  { name: 'MSB', aliases: ['Hàng Hải', 'Maritime'] },
  { name: 'SeABank', aliases: ['SSB', 'Đông Nam Á'] },
  { name: 'Eximbank', aliases: ['EIB', 'Xuất nhập khẩu'] },
  { name: 'LPBank', aliases: ['LPB', 'LienVietPostBank', 'Bưu điện Liên Việt'] },
  { name: 'Nam A Bank', aliases: ['NAB', 'Nam Á'] },
  { name: 'Bac A Bank', aliases: ['BAB', 'Bắc Á'] },
  { name: 'ABBANK', aliases: ['ABB', 'An Bình'] },
  { name: 'VietBank', aliases: ['VBB', 'Việt Nam Thương Tín'] },
  { name: 'PVcomBank', aliases: ['PVC', 'Đại chúng'] },
  { name: 'Kienlongbank', aliases: ['KLB', 'Kiên Long'] },
  { name: 'BVBank', aliases: ['BVB', 'Bản Việt', 'Viet Capital'] },
  { name: 'NCB', aliases: ['Quốc Dân'] },
  { name: 'Saigonbank', aliases: ['SGB', 'Sài Gòn Công Thương'] },
  { name: 'Cake by VPBank', aliases: ['Cake'] },
  { name: 'Timo', aliases: ['Ngân hàng số'] },
];

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();

/** Banks matching what the guide typed (name, code or former name, ignoring accents). Empty input → most used. */
export function suggestBanks(query: string, limit = 8): string[] {
  const q = normalize(query);
  if (!q) return VIETNAM_BANKS.slice(0, limit).map((b) => b.name);
  return VIETNAM_BANKS.filter(
    (b) => normalize(b.name).includes(q) || (b.aliases ?? []).some((a) => normalize(a).includes(q)),
  )
    .slice(0, limit)
    .map((b) => b.name);
}
