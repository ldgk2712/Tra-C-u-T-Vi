import { useState } from 'react';
import { elementCounts, tamPhuongTuChinh } from '../../core/analysis';
import { ELEMENT_LABEL, PALACE_TOPICS } from '../../core/constants';
import type { Chart } from '../../core/types';
import { ELEMENT_BG } from '../chart/StarName';

export function ElementBreakdown({ chart }: { chart: Chart }) {
  const [name, setName] = useState('Mệnh');
  const branch = chart.palaces.findIndex((p) => p.name === name);
  const group = tamPhuongTuChinh(chart, branch);
  const counts = elementCounts(group).map((c) => ({ ...c, total: c.main.length + c.minor.length }));
  const max = Math.max(...counts.map((c) => c.total));

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-12">
      <div>
        <label className="field-label" htmlFor="cung-ngu-hanh">Cung đang xét</label>
        <select id="cung-ngu-hanh" className="field" value={name} onChange={(e) => setName(e.target.value)}>
          {Object.keys(PALACE_TOPICS).map((n) => <option key={n}>{n}</option>)}
        </select>
        <p className="mt-3 text-sm leading-relaxed text-ink-2">
          Gồm {group.map((p) => p.name).join(', ')}. Bản Mệnh của bạn thuộc hành {ELEMENT_LABEL[chart.info.menhElement]}.
        </p>
      </div>
      <table className="w-full border-collapse text-[0.9375rem]">
        <caption className="sr-only">Số sao theo ngũ hành quanh cung {name}</caption>
        <thead>
          <tr className="border-b border-ink text-left text-sm text-ink-3">
            <th scope="col" className="w-16 pb-2 font-normal">Hành</th>
            <th scope="col" className="pb-2 font-normal">Số sao</th>
            <th scope="col" className="hidden w-[45%] pb-2 pl-6 font-normal sm:table-cell">Chính tinh thuộc hành này</th>
          </tr>
        </thead>
        <tbody>
          {counts.map((c) => (
            <tr key={c.element} className="border-b border-line align-middle" title={[...c.main, ...c.minor].join(', ')}>
              <th scope="row" className="py-3 text-left font-medium">{ELEMENT_LABEL[c.element]}</th>
              <td className="py-3">
                <span className="flex items-center gap-2.5">
                  <span className={`h-4 rounded-r-[4px] ${ELEMENT_BG[c.element]}`} style={{ width: `calc((100% - 2.5rem) * ${c.total / max})` }} aria-hidden />
                  <span className="tabular-nums">{c.total}</span>
                </span>
                <span className="mt-1 block text-sm text-ink-2 sm:hidden">{c.main.join(', ')}</span>
              </td>
              <td className="hidden py-3 pl-6 text-ink-2 sm:table-cell">{c.main.join(', ') || 'Không có'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
