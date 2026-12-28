import { readFileSync } from 'node:fs';
import { astro } from 'iztro';
import { parseCanChi } from '../../src/core/canChi';
import { generateChart } from '../../src/core/chart';
import type { Gender, HourKey } from '../../src/core/types';

export interface BirthCase {
  year: number;
  month: number;
  day: number;
  dob: string;
  hourIndex: number;
  hour: HourKey;
  gender: Gender;
  genderRef: 'male' | 'female';
  genderZh: '男' | '女';
  viewYear: number;
}

const ZH_STEM_TO_VI: Record<string, string> = {
  甲: 'Giáp', 乙: 'Ất', 丙: 'Bính', 丁: 'Đinh', 戊: 'Mậu',
  己: 'Kỷ', 庚: 'Canh', 辛: 'Tân', 壬: 'Nhâm', 癸: 'Quý',
};

const ZH_BRANCH_TO_INDEX: Record<string, number> = {
  子: 0, 丑: 1, 寅: 2, 卯: 3, 辰: 4, 巳: 5,
  午: 6, 未: 7, 申: 8, 酉: 9, 戌: 10, 亥: 11,
};

const ZH_PALACE_TO_VI: Record<string, string> = {
  命宫: 'Mệnh', 父母: 'Phụ Mẫu', 福德: 'Phúc Đức', 田宅: 'Điền Trạch',
  官禄: 'Quan Lộc', 仆役: 'Nô Bộc', 迁移: 'Thiên Di', 疾厄: 'Tật Ách',
  财帛: 'Tài Bạch', 子女: 'Tử Tức', 夫妻: 'Phu Thê', 兄弟: 'Huynh Đệ',
};

const ZH_CUC_TO_NUMBER: Record<string, number> = {
  水二局: 2, 木三局: 3, 金四局: 4, 土五局: 5, 火六局: 6,
};

const ZH_MAJOR_TO_VI: Record<string, string> = {
  紫微: 'Tử Vi', 天机: 'Thiên Cơ', 太阳: 'Thái Dương', 武曲: 'Vũ Khúc',
  天同: 'Thiên Đồng', 廉贞: 'Liêm Trinh', 天府: 'Thiên Phủ', 太阴: 'Thái Âm',
  贪狼: 'Tham Lang', 巨门: 'Cự Môn', 天相: 'Thiên Tướng', 天梁: 'Thiên Lương',
  七杀: 'Thất Sát', 破军: 'Phá Quân',
};

const ZH_CONSENSUS_MINOR_TO_VI: Record<string, string> = {
  禄存: 'Lộc Tồn',
  擎羊: 'Kình Dương',
  陀罗: 'Đà La',
  文昌: 'Văn Xương',
  文曲: 'Văn Khúc',
  左辅: 'Tả Phù',
  右弼: 'Hữu Bật',
  地空: 'Địa Không',
  地劫: 'Địa Kiếp',
  天马: 'Thiên Mã',
  红鸾: 'Hồng Loan',
  天喜: 'Thiên Hỷ',
};

function indexStars(chart: ReturnType<typeof generateChart>) {
  const byName = new Map<string, number>();
  for (const p of chart.palaces) {
    for (const s of [...p.mainStars, ...p.goodStars, ...p.badStars]) {
      byName.set(s.name.replace(/\s+/g, ' ').trim(), p.branch);
    }
  }
  return byName;
}

const { cases } = JSON.parse(readFileSync(0, 'utf8')) as { cases: BirthCase[] };

let total = 0;
let utc7VsUtc8Cases = 0;
let matchedLunarCases = 0;
const schoolDivergences = {
  khoiVietCanh: 0,
  hoaLinh: 0,
  tuHoa: 0,
  trangSinhNu: 0,
};
const unexplainedDiffs: string[] = [];

for (const bc of cases) {
  total += 1;
  const chart = generateChart({
    name: 'DiffIz',
    dob: bc.dob,
    hour: bc.hour,
    gender: bc.gender,
    viewYear: bc.viewYear,
  });
  const iz = astro.bySolar(`${bc.year}-${bc.month}-${bc.day}`, bc.hourIndex, bc.genderZh, false, 'zh-CN');
  const izLunar = iz.rawDates.lunarDate;

  const sameLunar =
    chart.info.lunar.year === izLunar.lunarYear &&
    chart.info.lunar.month === izLunar.lunarMonth &&
    chart.info.lunar.day === izLunar.lunarDay &&
    chart.info.lunar.leap === izLunar.isLeap;

  if (!sameLunar) {
    utc7VsUtc8Cases += 1;
    continue;
  }

  matchedLunarCases += 1;
  const tag = `${bc.dob} ${bc.hour} ${bc.gender}`;
  const addDiff = (msg: string) => {
    if (unexplainedDiffs.length < 30) unexplainedDiffs.push(`${tag}: ${msg}`);
  };

  const coreMenh = chart.palaces.find((p) => p.name === 'Mệnh')!.branch;
  const coreThan = chart.palaces.find((p) => p.isThan)!.branch;
  const izMenh = ZH_BRANCH_TO_INDEX[iz.earthlyBranchOfSoulPalace];
  const izThan = ZH_BRANCH_TO_INDEX[iz.earthlyBranchOfBodyPalace];
  const izCuc = ZH_CUC_TO_NUMBER[iz.fiveElementsClass];

  if (coreMenh !== izMenh) addDiff(`menhBranch ${coreMenh} vs iz ${izMenh}`);
  if (coreThan !== izThan) addDiff(`thanBranch ${coreThan} vs iz ${izThan}`);
  if (chart.info.cucNumber !== izCuc) addDiff(`cucNumber ${chart.info.cucNumber} vs iz ${izCuc}`);

  const coreStars = indexStars(chart);
  const izStars = new Map<string, number>();

  for (const ip of iz.palaces) {
    const b = ZH_BRANCH_TO_INDEX[ip.earthlyBranch];
    const cp = chart.palaces[b];
    const expectedName = ZH_PALACE_TO_VI[ip.name];
    const expectedStem = ZH_STEM_TO_VI[ip.heavenlyStem];

    if (cp.name !== expectedName) addDiff(`palace[${b}].name ${cp.name} vs iz ${expectedName}`);
    if (cp.stem !== expectedStem) addDiff(`palace[${b}].stem ${cp.stem} vs iz ${expectedStem}`);
    if (cp.daiVanStart !== ip.decadal.range[0]) {
      addDiff(`palace[${b}].daiVanStart ${cp.daiVanStart} vs iz ${ip.decadal.range[0]}`);
    }

    for (const s of ip.majorStars) {
      const vi = ZH_MAJOR_TO_VI[s.name];
      if (vi) izStars.set(vi, b);
    }
    for (const s of [...ip.minorStars, ...ip.adjectiveStars]) {
      const vi = ZH_CONSENSUS_MINOR_TO_VI[s.name];
      if (vi) izStars.set(vi, b);
      if (s.name === '天魁' || s.name === '天钺') {
        const nameVi = s.name === '天魁' ? 'Thiên Khôi' : 'Thiên Việt';
        if (coreStars.get(nameVi) !== b) schoolDivergences.khoiVietCanh += 1;
      }
      if (s.name === '火星' || s.name === '铃星') {
        const nameVi = s.name === '火星' ? 'Hỏa Tinh' : 'Linh Tinh';
        if (coreStars.get(nameVi) !== b) schoolDivergences.hoaLinh += 1;
      }
    }
  }

  for (const [starVi, izBranch] of izStars.entries()) {
    const coreBranch = coreStars.get(starVi);
    if (coreBranch !== izBranch) {
      addDiff(`consensus star ${starVi}: core=${coreBranch} vs iz=${izBranch}`);
    }
  }

  const { stem: ys } = parseCanChi(chart.info.yearCanChi);
  if (ys === 6 || ys === 8 || ys === 4) {
    schoolDivergences.tuHoa += 1;
  }
  if (chart.info.gender === 'Nữ giới') {
    schoolDivergences.trangSinhNu += 1;
  }
}

process.stdout.write(JSON.stringify({
  total,
  matchedLunarCases,
  utc7VsUtc8Cases,
  schoolDivergences,
  unexplainedDiffs,
}));
