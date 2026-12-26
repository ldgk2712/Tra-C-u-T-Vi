import React, { useRef, useState } from 'react';
import { HOUR_OPTIONS } from '../data/hours';
import { cn } from '../lib/utils';
import { Rays } from './StarLines';
import { Button } from './ui/Button';

export interface BirthForm {
  name: string;
  dob: string;
  hour: string;
  gender: string;
  viewYear: string;
}

type Errors = Partial<Record<'name' | 'date' | 'gender' | 'hour', string>>;

const inputClass = 'h-11 w-full relative rounded-[4px] border bg-dem-nhat px-3 text-base lg:max-xl:px-2 text-dem-chu placeholder:text-dem-phu/80 focus-visible:outline-offset-0 disabled:opacity-60';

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
  children ? <p id={id} className="relative mt-1.5 w-fit bg-dem pr-1.5 text-sm font-medium text-[#ffb3ad]">{children}</p> : null;

/**
 * Form lập lá số đặt trong chính bàn 12 cung: giờ sinh chọn ở 12 ô quanh Thiên Bàn.
 * Trên mobile, 12 ô xếp thành lưới bên dưới các trường còn lại.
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
  const dateProps = { inputMode: 'numeric' as const, autoComplete: 'off', 'aria-invalid': !!errors.date, 'aria-describedby': errors.date ? 'date-error' : undefined };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      aria-label="Lập lá số"
      className="grid grid-cols-4 gap-px border border-vien bg-vien md:grid-rows-[7rem_minmax(14rem,auto)_minmax(14rem,auto)_7rem]"
    >
      <div className="on-dem relative col-span-4 px-4 pb-6 pt-5 md:col-span-2 md:col-start-2 md:row-span-2 md:row-start-2 md:flex md:flex-col md:justify-center md:px-6 md:pb-28 xl:px-12">
        <Rays litId={picked?.id} className="hidden md:block" />
        <label htmlFor="fullname" className="relative self-start bg-dem pr-1.5 text-sm font-medium">Họ và tên</label>
        <input
          id="fullname" name="fullname" data-field="name" autoComplete="name" spellCheck={false} maxLength={99}
          value={name} onChange={(e) => { setName(e.target.value); clear('name'); }}
          aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined}
          className={cn(inputClass, 'mt-1.5', errors.name ? 'border-[#ffb3ad]' : 'border-dem-vien')}
        />
        <FieldError id="name-error">{errors.name}</FieldError>

        <fieldset className="mt-4">
          <legend className="relative bg-dem pr-1.5 text-sm font-medium">Ngày sinh dương lịch</legend>
          <div className="mt-1.5 grid grid-cols-[1fr_1.15fr_1.4fr] gap-2 lg:max-xl:gap-1.5">
            {([
              ['Ngày', day, setDay, 2], ['Tháng', month, setMonth, 2], ['Năm', year, setYear, 4],
            ] as const).map(([label, value, set, max], i) => (
              <input
                key={label} aria-label={`${label} sinh`} placeholder={label} data-field={i === 0 ? 'date' : undefined}
                value={value} onChange={(e) => { set(digits(e.target.value, max)); clear('date'); }}
                className={cn(inputClass, 'tabular-nums lg:max-xl:placeholder:text-[0.9375rem]', errors.date ? 'border-[#ffb3ad]' : 'border-dem-vien')}
                {...dateProps}
              />
            ))}
          </div>
          <FieldError id="date-error">{errors.date}</FieldError>
        </fieldset>

        <fieldset className="mt-4">
          <legend className="relative bg-dem pr-1.5 text-sm font-medium">Giới tính</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {[['Nam giới', 'Nam'], ['Nữ giới', 'Nữ']].map(([value, label], i) => (
              <label
                key={value}
                className={cn(
                  'relative grid h-11 cursor-pointer place-items-center rounded-[4px] border text-base transition-colors has-focus-visible:outline-3 has-focus-visible:outline-tia',
                  gender === value ? 'border-dem-chu bg-dem-chu font-semibold text-dem' : 'bg-dem-nhat hover:border-dem-chu',
                  gender !== value && (errors.gender ? 'border-[#ffb3ad]' : 'border-dem-vien'),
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

        <p className="relative mt-5 w-fit bg-dem pr-1.5 text-sm md:mt-4" aria-live="polite">
          {errors.hour ? <span id="hour-error" className="font-medium text-[#ffb3ad]">{errors.hour}</span>
            : picked ? <>Giờ sinh: <strong className="font-semibold">giờ {picked.name}</strong>, {picked.range}</>
              : <><span className="md:hidden">Chọn giờ sinh bên dưới. Nếu chưa chắc, hãy hỏi người thân hoặc xem giấy khai sinh.</span><span className="hidden md:inline">Chọn giờ sinh ở 12 ô xung quanh.</span></>}
        </p>
      </div>

      <div role="radiogroup" aria-label="Giờ sinh" aria-describedby={errors.hour ? 'hour-error' : undefined} className="contents">
        {HOUR_OPTIONS.map(({ id, name: branch, value, range, row, col }, i) => (
          <label
            key={id}
            style={{ '--r': row, '--c': col } as React.CSSProperties}
            className={cn(
              'relative flex min-h-16 min-w-0 cursor-pointer flex-col justify-center px-2.5 py-2 max-[359px]:px-1 transition-colors duration-150 has-focus-visible:z-10 has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 md:justify-between md:p-3.5 md:[grid-column:var(--c)] md:[grid-row:var(--r)]',
              hour === value ? 'on-tim has-focus-visible:outline-white' : 'bg-mat hover:bg-tim-nhat has-focus-visible:outline-tim',
            )}
          >
            <input type="radio" name="hour" value={value} checked={hour === value} data-field={i === 0 ? 'hour' : undefined}
              onChange={() => { setHour(value); clear('hour'); }} className="sr-only" />
            <span className="font-serif text-[1.375rem] font-bold leading-tight md:text-[1.75rem]">{branch}</span>
            <span className="whitespace-nowrap text-xs tabular-nums text-muc-phu md:text-sm">{range}</span>
          </label>
        ))}
      </div>

      <div className="on-dem col-span-4 p-4 md:z-10 md:col-span-2 md:col-start-2 md:row-start-3 md:self-end md:bg-transparent md:px-6 md:pb-8 xl:px-12">
        <Button type="submit" variant="light" disabled={submitting} className="min-h-12 w-full text-base">
          {submitting ? 'Đang lập lá số…' : 'Lập lá số'}
        </Button>
      </div>
    </form>
  );
};
