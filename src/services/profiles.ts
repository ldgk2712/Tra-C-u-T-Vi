import { DEEP_TOPICS, readingKey } from '../core/readings';
import type { BirthInput, Gender, HourKey } from '../core/types';

export interface SavedReading { text: string; at: string; model?: string; legacy?: boolean }

export interface Profile {
  id: string;
  source: 'cloud' | 'local';
  name: string;
  dob: string;
  hour: HourKey;
  gender: Gender;
  createdAt: string;
  readings: Record<string, SavedReading>;
}

export type ProfileInput = Pick<Profile, 'name' | 'dob' | 'hour' | 'gender'>;

export const sameBirth = (a: ProfileInput, b: ProfileInput) => a.dob === b.dob && a.hour === b.hour && a.gender === b.gender;

export const SAMPLE_ID = 'mau';
/** Ngày giờ minh họa, không thuộc về một người cụ thể; lá số vẫn do chính bộ máy an sao tính ra. */
export const SAMPLE: Profile = {
  id: SAMPLE_ID, source: 'local', name: 'Lá số mẫu', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', createdAt: '', readings: {},
};

export const toBirth = (p: ProfileInput, viewYear: number): BirthInput => ({ name: p.name, dob: p.dob, hour: p.hour, gender: p.gender, viewYear });

/** Tối đa số bài luận giữ trong một hồ sơ, để tài liệu Firestore không chạm trần 1 MiB. */
export const MAX_READINGS = 60;

export function trimReadings(readings: Record<string, SavedReading>): { kept: Record<string, SavedReading>; dropped: string[] } {
  const keys = Object.keys(readings).sort((a, b) => readings[b].at.localeCompare(readings[a].at));
  return { kept: Object.fromEntries(keys.slice(0, MAX_READINGS).map((k) => [k, readings[k]])), dropped: keys.slice(MAX_READINGS) };
}

interface OldAnalyses {
  holistic?: unknown;
  palaces?: Record<string, unknown>;
  self?: Record<string, unknown>;
  deep?: Record<string, unknown>;
  v2?: Record<string, SavedReading>;
}

/** Giữ lại câu hỏi cũ để tương thích ngược khi đọc bài luận v1 từ analyses.deep. */
export const LEGACY_DEEP_QUESTIONS: Record<string, string[]> = {
  'wealth-redefinition': [
    "Cửa tiền lớn nhất của tôi mở bằng cách nào — bằng sức, bằng đòn bẩy, hay bằng thời điểm?",
    "Trong 5 năm tới, tôi nên đặt cược vào thứ gì — một lần, mạnh, không do dự?",
    "Thứ gì trong mindset của tôi đang âm thầm giới hạn trần tiền của tôi mà tôi không nhận ra?",
    "Nếu chỉ dừng một thói quen hoặc kiểu quyết định, tôi nên dừng điều gì để giữ tiền tốt hơn?",
    "Tôi cần trở thành phiên bản nào của bản thân — về tư duy, về vị trí xã hội — để tiền tự tìm đến thay vì tôi phải đuổi theo?",
    "Đâu là một nước đi duy nhất mà nếu tôi thực hiện trong 12 tháng tới, nó tạo ra cách biệt không thể thu hẹp với người cùng trang lứa?",
    "Mệnh tôi thuận với việc tạo ra tài sản sinh tiền thụ động không — và nếu có, hình thức nào phù hợp nhất với cấu trúc mệnh của tôi?",
    "Giai đoạn nào trong đời tôi là 'cửa sổ vàng' — mà nếu tôi không hành động trong đó thì phải chờ thêm 10–12 năm nữa?",
  ],
};

/** Đọc bài luận của phiên bản trước (analyses.holistic/palaces/self/deep) sang khóa mới, đánh dấu là bản cũ. */
export function readReadings(analyses: OldAnalyses | undefined, viewYear: number, createdAt: string): Record<string, SavedReading> {
  const result: Record<string, SavedReading> = {};
  const add = (kind: 'holistic' | 'palace' | 'self' | 'deep', topic: string, text: unknown) => {
    if (typeof text === 'string' && text) result[readingKey({ kind, topic }, viewYear)] = { text, at: createdAt, legacy: true };
  };
  if (!analyses) return result;
  add('holistic', '', analyses.holistic);
  for (const [id, text] of Object.entries(analyses.palaces ?? {})) add('palace', id, text);
  for (const [id, text] of Object.entries(analyses.self ?? {})) add('self', id.replace(/^tieu-van-\d{4}$/, 'tieu-van'), text);
  for (const topic of DEEP_TOPICS) {
    topic.questions.forEach((q, i) => add('deep', `${topic.id}.${i}`, analyses.deep?.[`${topic.id}-${q}`]));
    const legacy = LEGACY_DEEP_QUESTIONS[topic.id];
    if (legacy) {
      legacy.forEach((q, i) => {
        const key = readingKey({ kind: 'deep', topic: `${topic.id}.${i}` }, viewYear);
        if (!result[key]) add('deep', `${topic.id}.${i}`, analyses.deep?.[`${topic.id}-${q}`]);
      });
    }
  }
  return { ...result, ...analyses.v2 };
}
