/** Giới hạn theo cửa sổ thời gian cố định, giữ trong bộ nhớ của một tiến trình. */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly windowMs: number, private readonly now: () => number = Date.now) {}

  /** Trả về 0 nếu được phép, hoặc số giây cần chờ. */
  take(key: string, limit: number): number {
    const now = this.now();
    if (this.hits.size > 10_000) for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k);
    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return 0;
    }
    if (entry.count >= limit) return Math.ceil((entry.resetAt - now) / 1000);
    entry.count++;
    return 0;
  }
}
