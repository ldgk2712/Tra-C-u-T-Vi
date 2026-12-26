import type { Element } from './types';

const NAP_AM: Record<string, string> = {
  'Giáp Tý': 'Hải trung kim', 'Ất Sửu': 'Hải trung kim',
  'Bính Dần': 'Lư trung hỏa', 'Đinh Mão': 'Lư trung hỏa',
  'Mậu Thìn': 'Đại lâm mộc', 'Kỷ Tỵ': 'Đại lâm mộc',
  'Canh Ngọ': 'Lộ bàng thổ', 'Tân Mùi': 'Lộ bàng thổ',
  'Nhâm Thân': 'Kiếm phong kim', 'Quý Dậu': 'Kiếm phong kim',
  'Giáp Tuất': 'Sơn đầu hỏa', 'Ất Hợi': 'Sơn đầu hỏa',
  'Bính Tý': 'Giản hạ thủy', 'Đinh Sửu': 'Giản hạ thủy',
  'Mậu Dần': 'Thành đầu thổ', 'Kỷ Mão': 'Thành đầu thổ',
  'Canh Thìn': 'Bạch lạp kim', 'Tân Tỵ': 'Bạch lạp kim',
  'Nhâm Ngọ': 'Dương liễu mộc', 'Quý Mùi': 'Dương liễu mộc',
  'Giáp Thân': 'Tuyền trung thủy', 'Ất Dậu': 'Tuyền trung thủy',
  'Bính Tuất': 'Ốc thượng thổ', 'Đinh Hợi': 'Ốc thượng thổ',
  'Mậu Tý': 'Tích lịch hỏa', 'Kỷ Sửu': 'Tích lịch hỏa',
  'Canh Dần': 'Tùng bách mộc', 'Tân Mão': 'Tùng bách mộc',
  'Nhâm Thìn': 'Trường lưu thủy', 'Quý Tỵ': 'Trường lưu thủy',
  'Giáp Ngọ': 'Sa trung kim', 'Ất Mùi': 'Sa trung kim',
  'Bính Thân': 'Sơn hạ hỏa', 'Đinh Dậu': 'Sơn hạ hỏa',
  'Mậu Tuất': 'Bình địa mộc', 'Kỷ Hợi': 'Bình địa mộc',
  'Canh Tý': 'Bích thượng thổ', 'Tân Sửu': 'Bích thượng thổ',
  'Nhâm Dần': 'Kim bạch kim', 'Quý Mão': 'Kim bạch kim',
  'Giáp Thìn': 'Phú đăng hỏa', 'Ất Tỵ': 'Phú đăng hỏa',
  'Bính Ngọ': 'Thiên hà thủy', 'Đinh Mùi': 'Thiên hà thủy',
  'Mậu Thân': 'Đại trạch thổ', 'Kỷ Dậu': 'Đại trạch thổ',
  'Canh Tuất': 'Thoa xuyến kim', 'Tân Hợi': 'Thoa xuyến kim',
  'Nhâm Tý': 'Tang đố mộc', 'Quý Sửu': 'Tang đố mộc',
  'Giáp Dần': 'Đại khê thủy', 'Ất Mão': 'Đại khê thủy',
  'Bính Thìn': 'Sa trung thổ', 'Đinh Tỵ': 'Sa trung thổ',
  'Mậu Ngọ': 'Thiên thượng hỏa', 'Kỷ Mùi': 'Thiên thượng hỏa',
  'Canh Thân': 'Thạch lựu mộc', 'Tân Dậu': 'Thạch lựu mộc',
  'Nhâm Tuất': 'Đại hải thủy', 'Quý Hợi': 'Đại hải thủy'
};

const ELEMENT_BY_WORD: Record<string, Element> = { kim: 'kim', 'mộc': 'moc', 'thủy': 'thuy', 'hỏa': 'hoa', 'thổ': 'tho' };

export function elementInText(text: string): Element {
  const found = text.toLowerCase().split(' ').map((word) => ELEMENT_BY_WORD[word]).filter(Boolean);
  if (!found.length) throw new Error(`Không xác định được ngũ hành của "${text}"`);
  // "Kiếm phong kim": hành nằm ở cuối. "Hỏa lục cục": hành nằm ở đầu.
  return found[found.length - 1];
}

export function napAm(yearCanChi: string): string {
  const value = NAP_AM[yearCanChi];
  if (!value) throw new Error(`Không có nạp âm cho năm ${yearCanChi}`);
  return value.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

const CYCLE: Element[] = ['kim', 'thuy', 'moc', 'hoa', 'tho'];

/** Kim → Thủy → Mộc → Hỏa → Thổ → Kim: cách 1 là sinh, cách 2 là khắc. */
export function cucMenhRelation(cuc: Element, menh: Element): string {
  const distance = (CYCLE.indexOf(menh) - CYCLE.indexOf(cuc) + 5) % 5;
  return ['Cục hòa Bản Mệnh', 'Cục sinh Bản Mệnh', 'Cục khắc Bản Mệnh', 'Bản Mệnh khắc Cục', 'Bản Mệnh sinh Cục'][distance];
}
