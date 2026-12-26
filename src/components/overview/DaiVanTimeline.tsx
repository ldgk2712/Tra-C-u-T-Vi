import { useEffect, useRef, useState } from 'react';
import { canChiOf, daiVanTimeline, tamPhuongTuChinh } from '../../core/analysis';
import { PALACE_TOPICS } from '../../core/constants';
import type { Chart } from '../../core/types';
import { Link } from '../../lib/router';
import { StarName } from '../chart/StarName';

/** Chín Đại Vận đầu (tới khoảng 95 tuổi); mỗi ô là 10 năm nên bề rộng bằng nhau. */
const SHOWN = 9;

export function DaiVanTimeline({ chart, base, query }: { chart: Chart; base: string; query: string }) {
  const all = daiVanTimeline(chart);
  const current = all.findIndex((v) => v.state === 'current');
  const vans = all.slice(0, Math.max(SHOWN, current + 1));
  const [picked, setPicked] = useState(Math.max(current, 0));
  const strip = useRef<HTMLOListElement>(null);
  const van = vans[picked];
  const { age, viewYear } = chart.info;

  useEffect(() => {
    const list = strip.current!;
    const item = list.children[picked] as HTMLElement;
    list.scrollTo({ left: item.offsetLeft - list.clientWidth / 2 + item.clientWidth / 2 });
  }, [picked]);

  const [, ...support] = tamPhuongTuChinh(chart, van.palace.branch);

  return (
    <div>
      <ol ref={strip} className="no-bar relative -mx-4 flex overflow-x-auto px-4 pt-7 lg:mx-0 lg:px-0">
        {vans.map((v, i) => {
          const on = i === picked;
          return (
            <li key={v.fromAge} className="relative min-w-[6.75rem] flex-1">
              {v.state === 'current' && (
                <span className="absolute -top-6 z-10 whitespace-nowrap text-xs font-semibold text-seal" style={{ left: `${((age - v.fromAge + 0.5) / 10) * 100}%`, transform: 'translateX(-50%)' }}>
                  {viewYear}
                  <span className="mx-auto block h-5 w-0.5 bg-seal" aria-hidden />
                </span>
              )}
              <button type="button" aria-pressed={on} onClick={() => setPicked(i)} aria-label={`Đại Vận ${v.fromAge} đến ${v.toAge} tuổi, cung ${v.palace.name}${v.state === 'current' ? ', đang diễn ra' : ''}`}
                className={`w-full border-t-4 pb-3 pr-2 pt-3 text-left ${on ? 'bg-wash' : 'hover:bg-wash/60'} ${v.state === 'current' ? 'border-ink' : v.state === 'past' ? 'border-line-strong' : 'border-line'} pl-2.5`}>
                <span className="block text-xs text-ink-3 tabular-nums">{v.fromYear}–{v.toYear}</span>
                <span className={`mt-0.5 block whitespace-nowrap text-[0.9375rem] ${on ? 'font-semibold' : 'font-medium'}`}>{v.palace.name}</span>
                <span className="block text-xs text-ink-2 tabular-nums">{v.fromAge}–{v.toAge} tuổi</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-x-12 gap-y-4 bg-wash p-5 md:grid-cols-[1fr_1fr] md:p-7" aria-live="polite">
        <div>
          <p className="text-sm text-ink-2">
            {van.state === 'current' ? `Đang ở năm thứ ${age - van.fromAge + 1} trên 10` : van.state === 'past' ? 'Đã qua' : `Bắt đầu sau ${van.fromAge - age} năm`} · {canChiOf(van.palace)}
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold">Cung {van.palace.name}</p>
          <p className="mt-1 leading-relaxed text-ink-2">{PALACE_TOPICS[van.palace.name]} thường trở thành chủ đề nổi bật của 10 năm này.</p>
          {current < 0 && <p className="mt-2 text-sm text-ink-2">Trong năm {viewYear}, lá số chưa tới tuổi khởi vận ({all[0].fromAge} tuổi âm).</p>}
        </div>
        <dl className="grid grid-cols-[6.5rem_1fr] content-start gap-y-2 text-[0.9375rem]">
          <dt className="text-ink-3">Chính tinh</dt>
          <dd className="font-medium">{van.palace.mainStars.length ? van.palace.mainStars.map((s) => <StarName key={s.name} star={s} className="mr-3" />) : 'Vô Chính Diệu'}</dd>
          <dt className="text-ink-3">Cát tinh</dt><dd>{van.palace.goodStars.map((s) => s.name).join(', ') || 'Không có'}</dd>
          <dt className="text-ink-3">Hung tinh</dt><dd>{van.palace.badStars.map((s) => s.name).join(', ') || 'Không có'}</dd>
          <dt className="text-ink-3">Hội chiếu</dt><dd>{support.map((p) => p.name).join(', ')}</dd>
        </dl>
        <p className="md:col-span-2"><Link className="link text-sm" href={`${base}/luan-giai/ban-than/xu-huong-dai-van${query}`}>Đọc luận giải về các Đại Vận</Link></p>
      </div>
    </div>
  );
}
