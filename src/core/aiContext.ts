import { canChiOf, currentDaiVan, daiVanTimeline, relationsOf, tieuHanPalace } from './analysis';
import { STATUS_LABEL } from './constants';
import { natalHoa } from './tuHoa';
import type { Chart, Palace, Star } from './types';

const starText = (s: Star) => (s.status ? `${s.name} (${STATUS_LABEL[s.status]})` : s.name);
const list = (stars: Star[]) => stars.map(starText).join(', ') || 'không có';

function palaceText(chart: Chart, p: Palace): string {
  const { tamHop, xungChieu } = relationsOf(p.branch);
  const name = (b: number) => chart.palaces[b].name;
  const marks = [p.isThan && 'Thân cư', p.isTuan && 'có Tuần', p.isTriet && 'có Triệt'].filter(Boolean).join(', ');
  return [
    `## Cung ${p.name} (${canChiOf(p)})${marks ? ` — ${marks}` : ''}`,
    `Chính tinh: ${p.mainStars.length ? list(p.mainStars) : 'Vô Chính Diệu'}`,
    `Cát tinh: ${list(p.goodStars)}`,
    `Hung tinh: ${list(p.badStars)}`,
    `Sao lưu ${chart.info.viewYear}: ${list(p.annualStars)}`,
    `Đại Vận: ${p.daiVanStart}–${p.daiVanStart + 9} tuổi âm. Tiểu Hạn các năm ${p.tieuHan}. Tràng Sinh: ${p.trangSinh}.`,
    `Tam hợp: ${tamHop.map(name).join(', ')}. Xung chiếu: ${name(xungChieu)}.`,
  ].join('\n');
}

/** Toàn bộ dữ kiện AI được phép dùng. Không gồm tên hay ngày sinh dương lịch của người dùng. */
export function chartContext(chart: Chart): string {
  const { info } = chart;
  const now = currentDaiVan(chart);
  return [
    '# Thông tin chung',
    `Năm sinh âm lịch: ${info.yearCanChi}. ${info.amDuong}, ${info.amDuongLy}.`,
    `Bản Mệnh: ${info.menh}. Cục: ${info.cuc}. Tương quan: ${info.cucMenhRelation}.`,
    `Mệnh Chủ: ${info.menhChu}. Thân Chủ: ${info.thanChu}.`,
    `Tứ Hóa bản mệnh: ${natalHoa(chart).map((h) => `${h.hoa} theo ${h.star} tại cung ${h.palace.name}`).join('; ')}.`,
    `Năm xem: ${info.viewYear} (${info.viewYearCanChi}), ${info.age} tuổi âm.`,
    `Đại Vận trong năm xem: ${now ? `cung ${now.palace.name}, ${now.fromAge}–${now.toAge} tuổi (${now.fromYear}–${now.toYear})` : 'chưa tới tuổi khởi vận'}.`,
    `Tiểu Hạn năm xem: cung ${tieuHanPalace(chart).name}.`,
    `Các Đại Vận: ${daiVanTimeline(chart).slice(0, 9).map((v) => `${v.fromYear}–${v.toYear} ${v.palace.name}`).join('; ')}.`,
    '',
    ...chart.palaces.map((p) => palaceText(chart, p)),
  ].join('\n');
}
