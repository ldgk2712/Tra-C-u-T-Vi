/** Ứng dụng AI mà chủ trang tự dùng bằng tài khoản của mình. `api` là gateway miễn phí, chạy tự động. */
export const CLIENTS = {
  claude: { name: 'Claude' },
  chatgpt: { name: 'ChatGPT' },
  gemini: { name: 'Gemini' },
  api: { name: 'API miễn phí' },
} as const;

export type ClientId = keyof typeof CLIENTS;
export const APPS = ['claude', 'chatgpt', 'gemini'] as const;
export type AppId = (typeof APPS)[number];
export const isApp = (id: unknown): id is AppId => (APPS as readonly unknown[]).includes(id);

export type Settings = {
  /** Ứng dụng nhận yêu cầu trước. */
  primary: AppId;
  /** Sau từng này phút chưa ai nhận thì mở thêm cho client kế tiếp. */
  escalateMinutes: number;
  /** Cho gateway API miễn phí viết khi các ứng dụng đều không nhận. */
  apiFallback: boolean;
  /** Duyệt mọi bài, không chỉ bài bị nghi có lỗi. */
  reviewAll: boolean;
};

export const DEFAULT_SETTINGS: Settings = { primary: 'claude', escalateMinutes: 30, apiFallback: false, reviewAll: false };

export function parseSettings(value: Record<string, unknown> | undefined): Settings {
  const minutes = Number(value?.escalateMinutes);
  return {
    primary: isApp(value?.primary) ? value.primary : DEFAULT_SETTINGS.primary,
    escalateMinutes: minutes >= 1 && minutes <= 1440 ? Math.round(minutes) : DEFAULT_SETTINGS.escalateMinutes,
    apiFallback: value?.apiFallback === true,
    reviewAll: value?.reviewAll === true,
  };
}

/** Thứ tự client cho một yêu cầu: client được chỉ định, client mặc định, các ứng dụng còn lại, rồi API. */
export function clientOrder(settings: Settings, pinned: string): ClientId[] {
  return [...new Set<ClientId>([...(isApp(pinned) ? [pinned] : []), settings.primary, ...APPS, ...(settings.apiFallback ? ['api' as const] : [])])];
}
