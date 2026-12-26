import type { CentralInfo } from '../data/mockData';

/** Vĩ độ và kinh độ Hà Nội. Lá số không hỏi nơi sinh, nên bản đồ sao luôn ghi rõ giả định này. */
const LAT = 21.03;
const LON = 105.85;
const RAD = Math.PI / 180;

/** Số đơn vị vẽ cho mỗi độ tính từ thiên cực. Khung vẽ rộng 100, thiên cực ở gốc toạ độ. */
export const SCALE = 1.22;

export interface BirthMoment { year: number; month: number; day: number; hour: number }

/** Giữa canh giờ sinh, vì một canh dài hai tiếng. */
export function birthMoment(info: CentralInfo): BirthMoment {
  const start = parseInt(info.birthHour, 10) || 0;
  return { year: +info.birthYear, month: +info.lunarMonth, day: +info.lunarDay, hour: (start + 1) % 24 };
}

/** Lúc này, tính theo giờ Việt Nam. */
export function nowMoment(): BirthMoment {
  const vn = new Date(Date.now() + 7 * 36e5);
  return { year: vn.getUTCFullYear(), month: vn.getUTCMonth() + 1, day: vn.getUTCDate(), hour: vn.getUTCHours() };
}

/** Từ ngày "yyyy-mm-dd" và khung giờ "13–15 giờ". */
export function momentOf(dob: string, range: string): BirthMoment {
  const [year, month, day] = dob.split('-').map(Number);
  return { year, month, day, hour: ((parseInt(range, 10) || 0) + 1) % 24 };
}

/** Giờ sao địa phương (độ), theo công thức gần đúng của IAU, giờ Việt Nam UTC+7. */
export function siderealAngle({ year, month, day, hour }: BirthMoment) {
  const julian = Date.UTC(year, month - 1, day, hour - 7) / 864e5 + 2440587.5;
  const greenwich = 280.46061837 + 360.98564736629 * (julian - 2451545);
  return (((greenwich + LON) % 360) + 360) % 360;
}

/** Phép chiếu cách đều quanh thiên cực, nhìn về hướng Bắc: phía trên là thiên đỉnh, phải là hướng Đông. */
export function project(ra: number, dec: number, sidereal = 0): [number, number] {
  const r = (90 - dec) * SCALE;
  const a = (ra - sidereal) * RAD;
  return [r * Math.sin(a), -r * Math.cos(a)];
}

/** Đường chân trời ở vĩ độ Hà Nội trong cùng phép chiếu, khép kín xuống đáy khung. */
export const HORIZON = (() => {
  const points: string[] = [];
  for (let h = 105; h <= 255; h += 5) {
    const dec = Math.atan(-Math.cos(h * RAD) / Math.tan(LAT * RAD)) / RAD;
    const [x, y] = project(h, dec);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${points.join('L')}L-140,140L140,140Z`;
})();
