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
  }
  return { ...result, ...analyses.v2 };
}
