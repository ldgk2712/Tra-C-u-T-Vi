import { BRANCHES } from './canChi';
import { ELEMENTS } from './constants';
import type { Chart, Element, Palace, Star } from './types';

export const canChiOf = (p: Palace) => `${p.stem} ${BRANCHES[p.branch]}`;

export const palaceByName = (chart: Chart, name: string) => chart.palaces.find((p) => p.name === name)!;
export const thanPalace = (chart: Chart) => chart.palaces.find((p) => p.isThan)!;
export const natalStars = (p: Palace): Star[] => [...p.mainStars, ...p.goodStars, ...p.badStars];

export interface Relations { tamHop: [number, number]; xungChieu: number }
export const relationsOf = (branch: number): Relations => ({
  tamHop: [(branch + 4) % 12, (branch + 8) % 12],
  xungChieu: (branch + 6) % 12,
});

/** Cung đang xét cùng hai cung tam hợp và cung xung chiếu. */
export function tamPhuongTuChinh(chart: Chart, branch: number): Palace[] {
  const { tamHop, xungChieu } = relationsOf(branch);
  return [branch, ...tamHop, xungChieu].map((b) => chart.palaces[b]);
}

export interface DaiVan { palace: Palace; fromAge: number; toAge: number; fromYear: number; toYear: number; state: 'past' | 'current' | 'future' }

/** Các Đại Vận theo thứ tự thời gian. Năm dương lịch suy từ tuổi âm. */
export function daiVanTimeline(chart: Chart): DaiVan[] {
  const { age, lunar } = chart.info;
  return [...chart.palaces]
    .sort((a, b) => a.daiVanStart - b.daiVanStart)
    .map((palace) => {
      const fromAge = palace.daiVanStart;
      const toAge = fromAge + 9;
      return {
        palace, fromAge, toAge,
        fromYear: lunar.year + fromAge - 1,
        toYear: lunar.year + toAge - 1,
        state: age > toAge ? 'past' : age < fromAge ? 'future' : 'current',
      };
    });
}

/** null khi chưa tới tuổi khởi vận đầu tiên (hoặc năm xem trước năm sinh). */
export const currentDaiVan = (chart: Chart) => daiVanTimeline(chart).find((v) => v.state === 'current') ?? null;

export const tieuHanPalace = (chart: Chart) =>
  chart.palaces.find((p) => p.tieuHan === chart.info.viewYearCanChi.split(' ')[1])!;

export interface ElementCount { element: Element; main: string[]; minor: string[] }

/**
 * Đếm sao bản mệnh theo ngũ hành trong một nhóm cung.
 * Không đếm trên cả 12 cung: mọi lá số đều có cùng bộ sao nên tổng luôn giống nhau.
 */
export function elementCounts(palaces: Palace[]): ElementCount[] {
  const names = (list: Star[], element: Element) => list.filter((s) => s.element === element).map((s) => s.name);
  return ELEMENTS.map((element) => ({
    element,
    main: palaces.flatMap((p) => names(p.mainStars, element)),
    minor: palaces.flatMap((p) => names([...p.goodStars, ...p.badStars], element)),
  }));
}
