/** Yêu cầu luận giải đang chờ, theo hồ sơ và bài. Nằm trong trình duyệt để khách rời trang rồi quay lại vẫn nhận được bài. */
const KEY = 'astrotuvi.pending';

function read(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
}

const slot = (profileId: string, key: string) => `${profileId}|${key}`;

export const pendingJob = (profileId: string, key: string): string | null => read()[slot(profileId, key)] ?? null;

export function setPendingJob(profileId: string, key: string, id: string | null) {
  const all = read();
  if (id) all[slot(profileId, key)] = id; else delete all[slot(profileId, key)];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* Trình duyệt chặn lưu trữ: vẫn chờ được khi trang còn mở. */ }
}

/** Đổi ngày giờ sinh hoặc xóa hồ sơ thì các bài đang chờ không còn thuộc về hồ sơ đó. */
export function clearPendingJobs(profileId: string) {
  const kept = Object.entries(read()).filter(([name]) => !name.startsWith(`${profileId}|`));
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept))); } catch { /* Không lưu được thì cũng không có gì để xóa. */ }
}
