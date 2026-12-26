import { memo } from 'react';

const HAN = [...'子丑寅卯辰巳午未申酉戌亥'];
const VIET = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
/** Nhị thập bát tú theo địa chi, mỗi nhóm đi thuận chiều kim đồng hồ. */
const MANSIONS = [
  ['Nguy', 'Hư', 'Nữ'], ['Ngưu', 'Đẩu'], ['Cơ', 'Vĩ'], ['Tâm', 'Phòng', 'Đê'], ['Cang', 'Giác'], ['Chẩn', 'Dực'],
  ['Trương', 'Tinh', 'Liễu'], ['Quỷ', 'Tỉnh'], ['Sâm', 'Chủy'], ['Tất', 'Mão', 'Vị'], ['Lâu', 'Khuê'], ['Bích', 'Thất'],
];

const polar = (angle: number, r: number) => {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [Math.cos(rad) * r, Math.sin(rad) * r] as const;
};
const ray = (angle: number, from: number, to: number) => {
  const [x1, y1] = polar(angle, from);
  const [x2, y2] = polar(angle, to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
};
const sector = (index: number, inner: number, outer: number) => {
  const [a, b] = [index * 30 - 15, index * 30 + 15];
  const [x1, y1] = polar(a, outer); const [x2, y2] = polar(b, outer);
  const [x3, y3] = polar(b, inner); const [x4, y4] = polar(a, inner);
  return `M${x1} ${y1}A${outer} ${outer} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${inner} ${inner} 0 0 0 ${x4} ${y4}Z`;
};

const TICKS = Array.from({ length: 180 }, (_, i) => ray(i * 2, i % 15 === 0 ? 282 : 288, 294)).join('');
const SPOKES = Array.from({ length: 12 }, (_, i) => ray(i * 30 + 15, 116, 276)).join('');

interface Props { hourBranch: number | null; yearBranch: number | null; title: string; lines: string[] }

/**
 * Thiên bàn trang chủ. Cung giờ sinh quay lên đỉnh và được tô son; năm sinh viền vàng.
 * Không phải trang trí: mọi ký hiệu đều phản ánh ngày giờ đang nhập.
 */
export const SkyDisc = memo(function SkyDisc({ hourBranch, yearBranch, title, lines }: Props) {
  const turn = hourBranch === null ? 0 : -(hourBranch > 6 ? hourBranch - 12 : hourBranch) * 30;
  return (
    <svg viewBox="-300 -300 600 600" role="img" aria-label={[title, ...lines].join('. ')} className="block h-auto w-full select-none">
      <g style={{ transform: `rotate(${turn}deg)`, transition: 'transform 0.9s cubic-bezier(.3,.7,.2,1)' }} fill="none">
        {hourBranch !== null && <path d={sector(hourBranch, 116, 276)} fill="#8e2b23" />}
        {yearBranch !== null && <path d={sector(yearBranch, 120, 212)} stroke="#c9a25e" strokeWidth="2" fill={yearBranch === hourBranch ? 'none' : '#2e2419'} />}
        <path d={TICKS} stroke="#c9a25e" strokeOpacity=".7" />
        <path d={SPOKES} stroke="#c9a25e" strokeOpacity=".28" />
        {[294, 276, 216, 116].map((r) => <circle key={r} r={r} stroke="#c9a25e" strokeOpacity={r === 294 ? 0.75 : 0.4} />)}
        {HAN.map((han, i) => {
          const on = i === hourBranch;
          return (
            <g key={han} transform={`rotate(${i * 30})`} textAnchor="middle">
              <text y="-163" fontSize="34" fontFamily="Địa Chi" fontWeight="500" fill={on ? '#fff4e2' : '#d9b877'}>{han}</text>
              <text y="-139" fontSize="13" className="font-sans" fill={on ? '#fff4e2' : '#b9ae9c'}>{VIET[i]}</text>
              {MANSIONS[i].map((m, k, all) => {
                const offset = (k - (all.length - 1) / 2) * (all.length === 3 ? 9.6 : 13);
                return <text key={m} transform={`rotate(${offset})`} y="-240" fontSize="12.5" className="font-sans" fill={on ? '#f6dcc8' : '#978a77'}>{m}</text>;
              })}
            </g>
          );
        })}
      </g>
      <path d="M0 -298l6 -10h-12z" transform="translate(0 14)" fill="#c9a25e" />
      <circle r="112" fill="#16120f" stroke="#c9a25e" strokeOpacity=".5" />
      <text textAnchor="middle" y={lines.length ? -24 : 0} fontSize="25" className="font-serif" fill="#f3ead9">{title}</text>
      {lines.map((line, i) => <text key={line} textAnchor="middle" y={6 + i * 22} fontSize="14" className="font-sans" fill="#b9ae9c">{line}</text>)}
    </svg>
  );
});
