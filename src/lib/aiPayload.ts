/** Định dạng lá số gửi cho dịch vụ AI. Giữ nguyên cấu trúc cũ để kết quả luận giải không đổi. */
import type { Palace } from '../data/mockData';

const nameWithThan = (p: Palace) => (p.isThan ? `${p.name} (Thân)` : p.name);

const fullName = (p: Palace) =>
  `${nameWithThan(p)} (tại ${p.canChi}) - Đại Hạn: ${p.age}, Tiểu Hạn: ${p.bottomLeft}, Tràng Sinh: ${p.bottomRight}`;

function starNames(p: Palace, withAnnual: boolean) {
  const names = [...p.mainStars, ...p.goodStars, ...p.badStars].map((s) => s.name);
  if (withAnnual && p.annualStars) names.push(...p.annualStars.map((s) => s.name));
  if (p.isTuan) names.push('Tuần');
  if (p.isTriet) names.push('Triệt');
  return names;
}

export const readingPayload = (palaces: Palace[]) =>
  Object.fromEntries(palaces.map((p) => [fullName(p), starNames(p, true)]));

export const palacePayload = (p: Palace) => ({ name: fullName(p), stars: starNames(p, true) });

export const chatPayload = (palaces: Palace[]) =>
  Object.fromEntries(palaces.map((p) => [`${nameWithThan(p)} (tại ${p.canChi})`, starNames(p, false)]));

/** Đổi lỗi kỹ thuật thành câu người dùng hiểu được. */
export function readableError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (message.startsWith('Lỗi:')) return message.replace(/^Lỗi:\s*/, '');
  if (/429|quota|RESOURCE_EXHAUSTED/i.test(message)) return 'Dịch vụ luận giải đã hết lượt dùng lúc này. Hãy thử lại sau ít phút.';
  if (/503|overloaded|UNAVAILABLE/i.test(message)) return 'Dịch vụ luận giải đang quá tải. Hãy thử lại sau ít phút.';
  if (/fetch|network/i.test(message)) return 'Không kết nối được tới dịch vụ luận giải. Kiểm tra mạng rồi thử lại.';
  return 'Dịch vụ luận giải không trả về kết quả. Hãy thử lại.';
}
