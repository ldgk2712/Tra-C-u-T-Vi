import { ChevronLeft, ChevronRight } from 'lucide-react';
import { canChiOf, daiVanTimeline, relationsOf, tieuHanPalace } from '../../core/analysis';
import { ELEMENT_LABEL, PALACE_TOPICS, STATUS_LABEL } from '../../core/constants';
import { hoaLinks } from '../../core/tuHoa';
import type { Chart, Star } from '../../core/types';
import { Link } from '../../lib/router';
import { ELEMENT_BG } from './StarName';

function StarList({ title, stars, empty, single }: { title: string; stars: Star[]; empty?: string; single?: boolean }) {
  if (!stars.length && !empty) return null;
  return (
    <section>
      <h3 className="border-b border-line pb-1 font-sans text-sm font-semibold tracking-normal">{title}</h3>
      {stars.length ? (
        <ul className={`mt-1.5 grid gap-x-4 gap-y-1 ${single ? 'text-base' : 'grid-cols-2 text-sm'}`}>
          {stars.map((s) => (
            <li key={s.name} className="flex items-baseline gap-2">
              <span className={`size-1.5 shrink-0 -translate-y-0.5 rotate-45 ${ELEMENT_BG[s.element]}`} aria-hidden />
              <span>{s.name} <span className="text-xs text-ink-3">{[ELEMENT_LABEL[s.element], s.status && STATUS_LABEL[s.status].toLowerCase()].filter(Boolean).join(', ')}</span></span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1.5 text-sm text-ink-2">{empty}</p>}
    </section>
  );
}

export function PalaceDetail({ chart, branch, onSelect, readingHref }: { chart: Chart; branch: number; onSelect: (b: number) => void; readingHref: string }) {
  const p = chart.palaces[branch];
  const { tamHop, xungChieu } = relationsOf(branch);
  const van = daiVanTimeline(chart).find((v) => v.palace.branch === branch)!;
  const jump = (b: number) => <button key={b} type="button" className="link min-h-8" onClick={() => onSelect(b)}>{chart.palaces[b].name}</button>;

  return (
    <div className="space-y-5">
      <header>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-2xl">Cung {p.name}</h2>
            <p className="mt-1 text-sm text-ink-2">{canChiOf(p)}. {PALACE_TOPICS[p.name]}.</p>
          </div>
          <div className="-mr-2 -mt-1 flex">
            <button type="button" className="btn-icon" aria-label="Cung trước" onClick={() => onSelect((branch + 11) % 12)}><ChevronLeft size={20} /></button>
            <button type="button" className="btn-icon" aria-label="Cung sau" onClick={() => onSelect((branch + 1) % 12)}><ChevronRight size={20} /></button>
          </div>
        </div>
        {(p.isThan || p.isTuan || p.isTriet) && (
          <ul className="mt-2 space-y-1 text-sm">
            {p.isThan && <li><strong className="font-semibold text-seal">Thân cư {p.name}.</strong> Cung Thân đóng tại đây, thường được đọc cho nửa sau cuộc đời.</li>}
            {p.isTuan && <li><strong className="font-semibold">Tuần</strong> án ngữ cung này.</li>}
            {p.isTriet && <li><strong className="font-semibold">Triệt</strong> án ngữ cung này.</li>}
          </ul>
        )}
      </header>

      <StarList title="Chính tinh" single stars={p.mainStars} empty={`Vô Chính Diệu: cung không có chính tinh, thường mượn chính tinh của cung xung chiếu (${chart.palaces[xungChieu].name}) để luận.`} />
      <StarList title="Cát tinh" stars={p.goodStars} />
      <StarList title="Hung tinh" stars={p.badStars} />
      <StarList title={`Sao lưu ${chart.info.viewYear}`} stars={p.annualStars} />

      <section>
        <h3 className="border-b border-line pb-1 font-sans text-sm font-semibold tracking-normal">Cung liên quan</h3>
        <dl className="mt-1.5 grid grid-cols-[7rem_1fr] gap-y-1 text-sm">
          <dt className="text-ink-3">Tam hợp</dt><dd className="flex gap-4">{tamHop.map(jump)}</dd>
          <dt className="text-ink-3">Xung chiếu</dt><dd>{jump(xungChieu)}</dd>
        </dl>
      </section>

      <section>
        <h3 className="border-b border-line pb-1 font-sans text-sm font-semibold tracking-normal">Thời gian</h3>
        <dl className="mt-1.5 grid grid-cols-[7rem_1fr] gap-y-1 text-sm tabular-nums">
          <dt className="text-ink-3">Đại Vận</dt><dd>{van.fromAge}–{van.toAge} tuổi âm ({van.fromYear}–{van.toYear}){van.state === 'current' && ', đang diễn ra'}</dd>
          <dt className="text-ink-3">Tiểu Hạn</dt><dd>Các năm {p.tieuHan}{tieuHanPalace(chart).branch === branch && `, gồm năm ${chart.info.viewYear}`}</dd>
          <dt className="text-ink-3">Tràng Sinh</dt><dd>{p.trangSinh}</dd>
        </dl>
      </section>

      <section>
        <h3 className="border-b border-line pb-1 font-sans text-sm font-semibold tracking-normal">Tứ Hóa theo can cung ({p.stem})</h3>
        <ul className="mt-1.5 space-y-1 text-sm">
          {hoaLinks(chart, p.stem).map((h) => (
            <li key={h.hoa} className="flex flex-wrap gap-x-2"><span className="w-[6.5rem] text-ink-3">{h.hoa}</span><span>{h.star} tại {jump(h.palace.branch)}</span></li>
          ))}
        </ul>
      </section>

      <Link href={readingHref} className="btn btn-ink w-full">Luận giải cung {p.name}</Link>
    </div>
  );
}
