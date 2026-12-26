import React, { useRef, useState } from 'react';
import { HOUR_OPTIONS } from '../data/hours';
import { momentOf, nowMoment } from '../lib/sky';
import { cn } from '../lib/utils';
import { StarMap } from './StarMap';
import { Button } from './ui/Button';

export interface BirthForm {
  name: string;
  dob: string;
  hour: string;
  gender: string;
  viewYear: string;
}

type Errors = Partial<Record<'name' | 'date' | 'gender' | 'hour', string>>;

const inputClass = 'h-12 w-full rounded-[2px] bg-men px-3 text-lg font-medium text-muc placeholder:font-normal placeholder:text-muc-phu lg:max-xl:px-2 focus-visible:outline-offset-0';
const invalid = 'shadow-[inset_0_0_0_3px_var(--color-loi)]';

function validateDate(day: string, month: string, year: string) {
  if (!day || !month || !year) return 'Nhập đủ ngày, tháng và năm sinh.';
  const [d, m, y] = [Number(day), Number(month), Number(year)];
  const date = new Date(y, m - 1, d);
  if (!/^\d{4}$/.test(year) || date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return 'Ngày này không có trong lịch. Kiểm tra lại ngày, tháng, năm (4 chữ số).';
  }
  if (y < 1900) return 'Năm sinh cần từ 1900 trở đi.';
  if (date > new Date()) return 'Ngày sinh không thể ở tương lai.';
  return undefined;
}

const FieldError: React.FC<{ id: string; children?: string }> = ({ id, children }) =>
  children ? <p id={id} className="mt-1.5 font-semibold leading-snug text-loi">{children}</p> : null;

/**
 * Form lập lá số đặt trong chính bàn 12 cung: giờ sinh chọn ở 12 ô quanh Thiên Bàn.
 * Trời sao phía trên xoay theo ngày giờ đang điền. Trên mobile, 12 ô xếp thành lưới bên dưới.
 */
export const BirthBoard: React.FC<{ onSubmit: (data: BirthForm) => void | Promise<void> }> = ({ onSubmit }) => {
  const formRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [gender, setGender] = useState('');
  const [hour, setHour] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const clear = (key: keyof Errors) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  const digits = (value: string, max: number) => value.replace(/\D/g, '').slice(0, max);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {
      name: name.trim() ? undefined : 'Nhập họ và tên.',
      date: validateDate(day, month, year),
      gender: gender ? undefined : 'Chọn giới tính, vì chiều đại vận phụ thuộc vào thông tin này.',
      hour: hour ? undefined : 'Chọn một ô giờ sinh.',
    };
    setErrors(next);
    const first = (['name', 'date', 'gender', 'hour'] as const).find((key) => next[key]);
    if (first) {
      formRef.current?.querySelector<HTMLInputElement>(`[data-field="${first}"]`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        dob: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
        hour,
        gender,
        viewYear: new Date().getFullYear().toString(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const picked = HOUR_OPTIONS.find((h) => h.value === hour);
  const moment = !validateDate(day, month, year)
    ? momentOf(`${year}-${month}-${day}`, picked?.range ?? '11')
    : nowMoment();
  const dateProps = { inputMode: 'numeric' as const, autoComplete: 'off', 'aria-invalid': !!errors.date, 'aria-describedby': errors.date ? 'date-error' : undefined };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      aria-label="Lập lá số"
      className="@container ghep grid-cols-4 max-sm:-mx-4 md:grid-rows-[6.5rem_auto_auto_6.5rem]"
    >
      <div className="col-span-4 flex flex-col md:col-span-2 md:col-start-2 md:row-span-2 md:row-start-2">
        <StarMap flat moment={moment} className="min-h-44 flex-1 md:min-h-60" />
        <div className="px-4 pb-6 pt-2 md:px-6 md:pb-24 xl:px-10">
        <label htmlFor="fullname" className="block font-semibold">Họ và tên</label>
        <input
          id="fullname" name="fullname" data-field="name" autoComplete="name" spellCheck={false} maxLength={99}
          value={name} onChange={(e) => { setName(e.target.value); clear('name'); }}
          aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined}
          className={cn(inputClass, 'mt-1', errors.name && invalid)}
        />
        <FieldError id="name-error">{errors.name}</FieldError>

        <fieldset className="mt-4">
          <legend className="font-semibold">Ngày sinh dương lịch</legend>
          <div className="mt-1 grid grid-cols-[1fr_1.15fr_1.4fr] gap-[3px]">
            {([
              ['Ngày', day, setDay, 2], ['Tháng', month, setMonth, 2], ['Năm', year, setYear, 4],
            ] as const).map(([label, value, set, max], i) => (
              <input
                key={label} aria-label={`${label} sinh`} placeholder={label} data-field={i === 0 ? 'date' : undefined}
                value={value} onChange={(e) => { set(digits(e.target.value, max)); clear('date'); }}
                className={cn(inputClass, 'tabular-nums', errors.date && invalid)}
                {...dateProps}
              />
            ))}
          </div>
          <FieldError id="date-error">{errors.date}</FieldError>
        </fieldset>

        <fieldset className="mt-4">
          <legend className="font-semibold">Giới tính</legend>
          <div className="mt-1 grid grid-cols-2 gap-[3px]">
            {[['Nam giới', 'Nam'], ['Nữ giới', 'Nữ']].map(([value, label], i) => (
              <label
                key={value}
                className={cn(
                  'grid h-12 cursor-pointer place-items-center rounded-[2px] text-lg transition-colors has-focus-visible:outline-3 has-focus-visible:outline-son',
                  gender === value ? 'bg-muc font-bold text-men' : 'bg-men font-medium hover:bg-white',
                  gender !== value && errors.gender && invalid,
                )}
              >
                <input type="radio" name="gender" value={value} checked={gender === value} data-field={i === 0 ? 'gender' : undefined}
                  onChange={() => { setGender(value); clear('gender'); }} aria-describedby={errors.gender ? 'gender-error' : undefined} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          <FieldError id="gender-error">{errors.gender}</FieldError>
        </fieldset>

        <p className="mt-4 text-[1.0625rem]" aria-live="polite">
          {errors.hour ? <span id="hour-error" className="font-semibold text-loi">{errors.hour}</span>
            : picked ? <>Giờ sinh: <strong className="font-bold">giờ {picked.name}</strong>, {picked.range}</>
              : <><span className="md:hidden">Chọn giờ sinh bên dưới. Nếu chưa chắc, hãy hỏi người thân hoặc xem giấy khai sinh.</span><span className="hidden md:inline">Chọn giờ sinh ở 12 ô xung quanh.</span></>}
        </p>
        </div>
      </div>

      <div role="radiogroup" aria-label="Giờ sinh" aria-describedby={errors.hour ? 'hour-error' : undefined} className="contents">
        {HOUR_OPTIONS.map(({ id, name: branch, value, range, row, col }, i) => (
          <label
            key={id}
            style={{ '--r': row, '--c': col } as React.CSSProperties}
            className={cn(
              'relative flex min-h-16 min-w-0 cursor-pointer flex-col justify-center px-2.5 py-2 max-[359px]:px-1 transition-colors duration-150 has-focus-visible:z-10 has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 md:justify-between md:p-3.5 md:[grid-column:var(--c)] md:[grid-row:var(--r)]',
              'bg-men hover:bg-white has-focus-visible:outline-son', hour === value && 'text-son shadow-[inset_0_0_0_4px_var(--color-son)]',
            )}
          >
            <input type="radio" name="hour" value={value} checked={hour === value} data-field={i === 0 ? 'hour' : undefined}
              onChange={() => { setHour(value); clear('hour'); }} className="sr-only" />
            <span className="text-[1.375rem] font-bold leading-tight md:text-[2rem] md:font-extrabold">{branch}</span>
            <span className="whitespace-nowrap text-xs tabular-nums text-muc-phu md:text-base">{range}</span>
          </label>
        ))}
      </div>

      <div className="col-span-4 px-4 pt-3 md:z-10 md:col-span-2 md:col-start-2 md:row-start-3 md:self-end md:px-6 md:pb-6 xl:px-10">
        <Button type="submit" disabled={submitting} className="min-h-13 w-full text-lg">
          {submitting ? 'Đang lập lá số…' : 'Lập lá số'}
        </Button>
      </div>
    </form>
  );
};
