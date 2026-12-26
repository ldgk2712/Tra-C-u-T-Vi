import React from 'react';
import type { CentralInfo } from '../data/mockData';
import { ANCHORS, birthSummary, getRelations } from '../lib/chartView';

const line = (a: string, b: string) => {
  const [x1, y1] = ANCHORS[a];
  const [x2, y2] = ANCHORS[b];
  return { x1, y1, x2, y2 };
};

/** 12 tia nối tâm với 12 cung: khung mờ để đọc hướng của các đường chiếu. */
const Rays = () => (
  <g stroke="var(--color-dem-vien)" strokeOpacity="0.28" strokeWidth="1">
    {Object.entries(ANCHORS).map(([id, [x, y]]) => (
      <line key={id} x1="50" y1="50" x2={x} y2={y} vectorEffect="non-scaling-stroke" />
    ))}
  </g>
);

const Fact: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <dt className="text-xs text-dem-phu">{label}</dt>
    <dd className="text-sm font-medium leading-snug text-dem-chu">{children}</dd>
  </div>
);

export const ThienBan: React.FC<{ info: CentralInfo; selectedId: string | null }> = ({ info, selectedId }) => {
  const birth = birthSummary(info);
  const relations = selectedId ? getRelations(selectedId) : null;

  return (
    <div className="on-dem relative flex size-full items-center justify-center overflow-hidden">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true"><Rays /></svg>
      {relations && selectedId && (
        <svg
          key={selectedId} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
          className="tia absolute inset-0 size-full"
          style={{ '--x': `${ANCHORS[selectedId][0]}%`, '--y': `${ANCHORS[selectedId][1]}%` } as React.CSSProperties}
          stroke="var(--color-tia)" fill="none"
        >
          <polygon points={[selectedId, ...relations.tamHop].map((id) => ANCHORS[id].join(',')).join(' ')} strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <line {...line(selectedId, relations.xungChieu)} strokeWidth="2" strokeDasharray="3 6" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {/* Khối chữ có viền tối nhòe ra ngoài để đường nối không cắt ngang tên */}
      <div className="relative mx-3 my-6 max-w-[82%] bg-dem/75 text-center shadow-[0_0_12px_6px_rgb(27_20_40/0.75)] @min-[600px]:my-9 @min-[600px]:shadow-[0_0_16px_8px_rgb(27_20_40/0.75)]">
        <p className="font-serif text-xl font-bold leading-tight [overflow-wrap:anywhere] @min-[600px]:text-[1.75rem] @min-[840px]:text-4xl">{info.name}</p>
        <p className="mt-1.5 text-xs text-dem-phu @min-[600px]:text-sm">{birth.solar}, giờ {birth.hourBranch}</p>
        <p className="mt-1 text-xs text-dem-phu @min-[600px]:hidden">{info.menh}<br />{info.cuc}</p>
        <dl className="mx-auto mt-5 hidden grid-cols-2 gap-x-6 gap-y-3 text-left @min-[600px]:grid">
          <Fact label="Âm lịch">{birth.lunar}</Fact>
          <Fact label="Giờ sinh">{birth.hour}</Fact>
          <Fact label="Bản mệnh">{info.menh}</Fact>
          <Fact label="Cục">{info.cuc}</Fact>
          <Fact label="Mệnh chủ">{info.menhChu}</Fact>
          <Fact label="Thân chủ">{info.thanChu}</Fact>
          <Fact label="Âm dương">{info.amDuong}, {info.amDuongNghichLy.replace(/^Âm dương /, '')}</Fact>
          <Fact label="Năm xem">{info.viewYear} {info.viewYearCanChi}, {info.age}{'\u00a0'}tuổi</Fact>
        </dl>
      </div>
    </div>
  );
};
