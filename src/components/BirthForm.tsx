import { useId, useMemo, useState, type ClipboardEvent, type FormEvent, type ReactNode } from 'react';
import { ChartError, parseDate } from '../core/chart';
import { HOURS } from '../core/constants';
import { formatDate, leapMonthOf, toIso, toLunar, toSolar } from '../core/lunar';
import type { CalendarDate, Gender, HourKey } from '../core/types';
import type { ProfileInput } from '../services/profiles';

type Calendar = 'solar' | 'lunar';

interface Props {
  initial?: ProfileInput;
  submitLabel: string;
  busyLabel: string;
  onSubmit: (input: ProfileInput) => Promise<void>;
  /** Báo mỗi khi ngày hoặc giờ hợp lệ, để trang chủ vẽ thiên bàn theo. */
  onPreview?: (preview: { solar: CalendarDate | null; hour: HourKey | null }) => void;
  footer?: ReactNode;
}

const pad = (v: string) => (v ? v.padStart(2, '0') : '');

function isLeapable(cal: Calendar, m: string, y: string): boolean {
  const yn = Number(y);
  return cal === 'lunar' && y.length === 4 && yn >= 1900 && yn <= 2100 && leapMonthOf(yn) === Number(m);
}

/** Đọc ba ô ngày/tháng/năm thành ngày dương lịch, hoặc nêu lý do chưa được. */
function readDate(calendar: Calendar, day: string, month: string, year: string, leap: boolean): { solar: CalendarDate } | { error: string } | null {
  if (!day || !month || year.length < 4) return null;
  const date = { day: Number(day), month: Number(month), year: Number(year) };
  if (date.month < 1 || date.month > 12) return { error: 'Tháng cần từ 1 đến 12.' };
  try {
    if (calendar === 'solar') return { solar: parseDate(toIso(date)) };
    if (date.day < 1 || date.day > 30) return { error: 'Ngày âm lịch cần từ 1 đến 30.' };
    parseDate(toIso({ ...date, day: 1 }));
    const solar = toSolar(date, leap);
    return solar ? { solar: parseDate(toIso(solar)) } : { error: `Tháng ${date.month}${leap ? ' nhuận' : ''} năm ${date.year} âm lịch không có ngày ${date.day}.` };
  } catch (error) {
    if (error instanceof ChartError) return { error: error.message };
    throw error;
  }
}

export function BirthForm({ initial, submitLabel, busyLabel, onSubmit, onPreview, footer }: Props) {
  const id = useId();
  const start = useMemo(() => { try { return initial ? parseDate(initial.dob) : null; } catch { return null; } }, [initial]);
  const [name, setName] = useState(initial?.name ?? '');
  const [calendar, setCalendar] = useState<Calendar>('solar');
  const [day, setDay] = useState(start ? pad(String(start.day)) : '');
  const [month, setMonth] = useState(start ? pad(String(start.month)) : '');
  const [year, setYear] = useState(start ? String(start.year) : '');
  const [leap, setLeap] = useState(false);
  const [hour, setHour] = useState<HourKey | ''>(initial?.hour ?? '');
  const [gender, setGender] = useState<Gender | ''>(initial?.gender ?? '');
  const [errors, setErrors] = useState<{ date?: string; hour?: string; gender?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const canLeap = isLeapable(calendar, month, year);
  const read = readDate(calendar, day, month, year, leap && canLeap);
  const solar = read && 'solar' in read ? read.solar : null;
  const lunar = solar ? toLunar(solar) : null;

  const edit = (next: { day?: string; month?: string; year?: string; leap?: boolean; calendar?: Calendar; hour?: HourKey }) => {
    const v = { day, month, year, leap, calendar, hour, ...next };
    setDay(v.day); setMonth(v.month); setYear(v.year); setLeap(v.leap); setCalendar(v.calendar); setHour(v.hour);
    setErrors((e) => ({ ...e, ...(next.hour ? { hour: undefined } : { date: undefined }) }));
    const result = readDate(v.calendar, v.day, v.month, v.year, v.leap && isLeapable(v.calendar, v.month, v.year));
    onPreview?.({ solar: result && 'solar' in result ? result.solar : null, hour: v.hour || null });
  };

  /** Đổi lịch thì đổi luôn con số đang hiển thị, để vẫn là cùng một ngày. */
  const switchCalendar = (to: Calendar) => {
    if (to === calendar) return;
    if (!solar || !lunar) { edit({ calendar: to, leap: false }); return; }
    const d = to === 'lunar' ? lunar : solar;
    edit({ calendar: to, day: pad(String(d.day)), month: pad(String(d.month)), year: String(d.year), leap: to === 'lunar' && lunar.leap });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const next = {
      date: solar ? undefined : read && 'error' in read ? read.error : 'Nhập đủ ngày, tháng và năm sinh (4 chữ số).',
      hour: hour ? undefined : 'Chọn giờ sinh. Giờ quyết định vị trí cung Mệnh.',
      gender: gender ? undefined : 'Chọn giới tính. Giới tính quyết định chiều Đại Vận.',
    };
    setErrors(next);
    if (!solar || !hour || !gender) {
      form.querySelector<HTMLElement>(next.date ? '[data-first=date]' : next.hour ? '[data-first=hour]' : '[data-first=gender]')?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ name: name.trim() || 'Chưa đặt tên', dob: toIso(solar), hour, gender });
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Chưa lưu được. Vui lòng thử lại.' });
    } finally {
      setBusy(false);
    }
  };

  const digits = (value: string, max: number) => value.replace(/\D/g, '').slice(0, max);
  const jump = (event: { currentTarget: HTMLInputElement }, shouldJump: boolean) => {
    if (!shouldJump) return;
    const next = event.currentTarget.parentElement?.nextElementSibling?.querySelector('input') as HTMLInputElement | null;
    if (next) {
      next.focus();
      next.select();
    }
  };
  const pasteDate = (event: ClipboardEvent<HTMLInputElement>) => {
    const raw = event.clipboardData.getData('text').trim();
    const dmy = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(raw);
    const ymd = /^(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})$/.exec(raw);
    if (!dmy && !ymd) return;
    event.preventDefault();
    const [d, m, y] = dmy ? [dmy[1], dmy[2], dmy[3]] : [ymd![3], ymd![2], ymd![1]];
    edit({ day: pad(d), month: pad(m), year: y });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <label className="field-label" htmlFor={`${id}-name`}>Tên hồ sơ <span className="font-normal text-ink-3">(không bắt buộc)</span></label>
        <input id={`${id}-name`} className="field" value={name} maxLength={80} autoComplete="off" placeholder="Ví dụ: Tôi, Mẹ, An" onChange={(e) => setName(e.target.value)} />
      </div>

      <fieldset aria-describedby={`${id}-date-note`}>
        <div className="mb-1.5 flex items-center justify-between gap-4">
          <legend className="contents"><span className="text-sm font-medium">Ngày sinh</span></legend>
          <div className="flex text-sm" role="group" aria-label="Loại lịch">
            {(['solar', 'lunar'] as const).map((c) => (
              <button key={c} type="button" aria-pressed={calendar === c} onClick={() => switchCalendar(c)}
                className={`min-h-9 border-b-2 px-3 ${calendar === c ? 'border-seal font-semibold' : 'border-transparent text-ink-3 hover:text-ink'}`}>
                {c === 'solar' ? 'Dương lịch' : 'Âm lịch'}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-2">
          <label><span className="sr-only">Ngày</span>
            <input data-first="date" className="field text-center tabular-nums" inputMode="numeric" placeholder="Ngày" value={day} aria-invalid={Boolean(errors.date)}
              onChange={(e) => { const v = digits(e.target.value, 2); edit({ day: v }); jump(e, v !== day && v.length === 2); }} onBlur={() => setDay((d) => (d ? pad(d) : d))} onPaste={pasteDate} />
          </label>
          <label><span className="sr-only">Tháng</span>
            <input className="field text-center tabular-nums" inputMode="numeric" placeholder="Tháng" value={month} aria-invalid={Boolean(errors.date)}
              onChange={(e) => { const v = digits(e.target.value, 2); edit({ month: v }); jump(e, v !== month && v.length === 2); }} onBlur={() => setMonth((m) => (m ? pad(m) : m))} onPaste={pasteDate} />
          </label>
          <label><span className="sr-only">Năm</span>
            <input className="field text-center tabular-nums" inputMode="numeric" placeholder="Năm" value={year} aria-invalid={Boolean(errors.date)}
              onChange={(e) => edit({ year: digits(e.target.value, 4) })} onPaste={pasteDate} />
          </label>
        </div>
        {canLeap && (
          <label className="mt-2 flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-seal" checked={leap} onChange={(e) => edit({ leap: e.target.checked })} />
            Sinh vào tháng {Number(month)} nhuận
          </label>
        )}
        <p id={`${id}-date-note`} aria-live="polite" className={`mt-1.5 min-h-5 text-xs ${errors.date || (read && 'error' in read) ? 'text-seal' : 'text-ink-3'}`}>
          {errors.date ?? (read && 'error' in read ? read.error
            : solar && lunar ? (calendar === 'solar'
              ? `Âm lịch: ngày ${lunar.day} tháng ${lunar.month}${lunar.leap ? ' nhuận' : ''} năm ${lunar.year}`
              : `Dương lịch: ${formatDate(solar)}`) : 'Theo giấy khai sinh hoặc lời kể của gia đình.')}
        </p>
      </fieldset>

      <div>
        <label className="field-label" htmlFor={`${id}-hour`}>Giờ sinh</label>
        <select id={`${id}-hour`} data-first="hour" className="field" value={hour} aria-invalid={Boolean(errors.hour)} onChange={(e) => edit({ hour: e.target.value as HourKey })}>
          <option value="" disabled>Chọn khung giờ</option>
          {HOURS.map((h) => <option key={h.key} value={h.key}>{h.range} · giờ {h.branch}</option>)}
        </select>
        {errors.hour && <p className="mt-1.5 text-xs text-seal">{errors.hour}</p>}
        {hour === 'ty' && <p className="mt-1.5 text-xs text-ink-3">Sinh từ 23:00 đến 23:59: lá số tính theo đúng ngày bạn nhập. Nếu gia đình tính giờ này sang ngày hôm sau, hãy nhập ngày hôm sau.</p>}
      </div>

      <fieldset>
        <legend className="field-label">Giới tính</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['Nam giới', 'Nữ giới'] as const).map((g, i) => (
            <label key={g} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-[3px] border text-[0.9375rem] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-bronze ${gender === g ? 'border-ink bg-ink font-medium text-paper' : 'border-line-strong bg-white hover:border-ink'}`}>
              <input type="radio" name={`${id}-gender`} data-first={i === 0 ? 'gender' : undefined} className="sr-only" checked={gender === g} onChange={() => { setGender(g); setErrors((e) => ({ ...e, gender: undefined })); }} />
              {i === 0 ? 'Nam' : 'Nữ'}
            </label>
          ))}
        </div>
        {errors.gender && <p className="mt-1.5 text-xs text-seal">{errors.gender}</p>}
      </fieldset>

      {errors.form && <p role="alert" className="text-sm text-seal">{errors.form}</p>}
      <button type="submit" disabled={busy} className="btn btn-seal w-full !min-h-12 !text-base">{busy ? busyLabel : submitLabel}</button>
      {footer}
    </form>
  );
}
