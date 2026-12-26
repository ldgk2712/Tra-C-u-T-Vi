import React from 'react';
import type { CentralInfo } from '../data/mockData';
import { birthSummary, titleCase } from '../lib/chartView';
import { Rays, RelationLines } from './StarLines';

const Fact: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <dt className="text-xs text-dem-phu">{label}</dt>
    <dd className="text-sm font-medium leading-snug text-dem-chu">{children}</dd>
  </div>
);

export const ThienBan: React.FC<{ info: CentralInfo; selectedId: string | null }> = ({ info, selectedId }) => {
  const birth = birthSummary(info);

  return (
    <div className="on-dem relative flex size-full items-center justify-center overflow-hidden">
      <Rays />
      {selectedId && <RelationLines key={selectedId} id={selectedId} />}
      {/* Khối chữ có viền tối nhòe ra ngoài để đường nối không cắt ngang tên */}
      <div className="relative mx-3 my-6 max-w-[82%] bg-dem/90 text-center shadow-[0_0_12px_6px_rgb(27_20_40/0.9)] @min-[600px]:my-9 @min-[600px]:shadow-[0_0_16px_8px_rgb(27_20_40/0.9)]">
        <p className="font-serif text-xl font-bold leading-tight [overflow-wrap:anywhere] @min-[600px]:text-[1.75rem] @min-[840px]:text-4xl">{info.name}</p>
        <p className="mt-1.5 text-xs text-dem-phu @min-[600px]:text-sm">{birth.solar}, giờ {birth.hourBranch}</p>
        <p className="mt-1 text-xs text-dem-phu @min-[600px]:hidden">{info.menh}<br />{info.cuc}</p>
        <dl className="mx-auto mt-5 hidden grid-cols-2 gap-x-6 gap-y-3 text-left @min-[600px]:grid">
          <Fact label="Âm lịch">{birth.lunar}</Fact>
          <Fact label="Giờ sinh">{birth.hour}</Fact>
          <Fact label="Bản mệnh">{info.menh}</Fact>
          <Fact label="Cục">{info.cuc}</Fact>
          <Fact label="Mệnh chủ">{titleCase(info.menhChu)}</Fact>
          <Fact label="Thân chủ">{titleCase(info.thanChu)}</Fact>
          <Fact label="Âm dương">{info.amDuong}, {info.amDuongNghichLy.replace(/^Âm dương /, '')}</Fact>
          <Fact label="Năm xem">{info.viewYear} {info.viewYearCanChi}, {info.age}{'\u00a0'}tuổi</Fact>
        </dl>
      </div>
    </div>
  );
};
