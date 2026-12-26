import type { ReactNode } from 'react';
import { canChiOf, palaceByName, thanPalace, tieuHanPalace } from '../../core/analysis';
import { ELEMENT_LABEL, HOA_NAMES, PALACE_TOPICS } from '../../core/constants';
import { natalHoa } from '../../core/tuHoa';
import type { Chart, Palace } from '../../core/types';
import { Link } from '../../lib/router';
import { StarName } from '../chart/StarName';
import { DaiVanTimeline } from './DaiVanTimeline';
import { ElementBreakdown } from './ElementBreakdown';

const RELATION_NOTE: Record<string, string> = {
  'Cục hòa Bản Mệnh': 'Cục và Mệnh cùng hành. Thường được hiểu là con người và hoàn cảnh tương đồng, ít phải gượng ép.',
  'Cục sinh Bản Mệnh': 'Hành của Cục nuôi dưỡng hành của Mệnh. Thường được hiểu là hoàn cảnh nâng đỡ bản thân.',
  'Bản Mệnh sinh Cục': 'Hành của Mệnh nuôi hành của Cục. Thường được hiểu là bản thân bỏ nhiều công sức để vun đắp hoàn cảnh.',
  'Cục khắc Bản Mệnh': 'Hành của Cục khắc hành của Mệnh. Thường được hiểu là hoàn cảnh đặt ra nhiều thử thách để rèn mình.',
  'Bản Mệnh khắc Cục': 'Hành của Mệnh khắc hành của Cục. Thường được hiểu là bản thân phải chủ động điều khiển hoàn cảnh.',
};

const Section = ({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) => (
  <section aria-labelledby={id} className="pt-14">
    <div className="mb-5 max-w-2xl">
      <h2 id={id} className="text-[1.625rem]">{title}</h2>
      {note && <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">{note}</p>}
    </div>
    {children}
  </section>
);

const Stars = ({ palace, words }: { palace: Palace; words?: boolean }) =>
  palace.mainStars.length
    ? <>{palace.mainStars.map((s, i) => <span key={s.name}>{i > 0 && ', '}<StarName star={s} words={words} /></span>)}</>
    : <span className="text-ink-3">Vô Chính Diệu</span>;

export function Overview({ chart, base, query }: { chart: Chart; base: string; query: string }) {
  const { info } = chart;
  const menh = palaceByName(chart, 'Mệnh');
  const than = thanPalace(chart);
  const tieuHan = tieuHanPalace(chart);
  const annual = chart.palaces.filter((p) => p.annualStars.length);

  return (
    <div className="shell">
      <section aria-labelledby="ban-menh" className="pt-9">
        <h2 id="ban-menh" className="sr-only">Bản mệnh</h2>
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="text-sm text-ink-3">Cung Mệnh tại {canChiOf(menh)}</p>
            <p className="mt-1 font-serif text-[clamp(2rem,6vw,3.25rem)] font-semibold leading-[1.15]"><Stars palace={menh} words /></p>
            <p className="mt-3 max-w-prose leading-relaxed text-ink-2">
              {menh.mainStars.length
                ? 'Chính tinh ở cung Mệnh là điểm bắt đầu khi đọc bản tính và nền tảng của một người.'
                : `Cung Mệnh không có chính tinh, nên thường mượn chính tinh của cung Thiên Di đối diện (${palaceByName(chart, 'Thiên Di').mainStars.map((s) => s.name).join(', ')}) để luận.`}
              {menh.isTuan && ' Có Tuần án ngữ.'}{menh.isTriet && ' Có Triệt án ngữ.'}{' '}
              {than === menh ? 'Thân cũng cư tại Mệnh.' : <>Thân cư {than.name}, với <Stars palace={than} />.</>}
            </p>
          </div>
          <div className="border-l-2 border-seal pl-5">
            <p className="text-sm text-ink-3">Tương quan Mệnh – Cục</p>
            <p className="mt-1 font-serif text-2xl font-semibold">{info.cucMenhRelation}</p>
            <p className="mt-2 leading-relaxed text-ink-2">{RELATION_NOTE[info.cucMenhRelation]}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[0.9375rem]">
              <dt className="text-ink-3">Bản Mệnh</dt><dd className="font-medium">{info.menh} (hành {ELEMENT_LABEL[info.menhElement]})</dd>
              <dt className="text-ink-3">Cục</dt><dd className="font-medium">{info.cuc} (hành {ELEMENT_LABEL[info.cucElement]})</dd>
              <dt className="text-ink-3">Âm dương</dt><dd className="font-medium">{info.amDuong}, {info.amDuongLy.toLowerCase()}</dd>
              <dt className="text-ink-3">Chủ Mệnh, chủ Thân</dt><dd className="font-medium">{info.menhChu}, {info.thanChu}</dd>
            </dl>
          </div>
        </div>
      </section>

      <Section id="dai-van" title="Đại Vận" note="Mỗi Đại Vận kéo dài 10 năm và đóng tại một cung. Chọn một giai đoạn để xem cung chủ và các sao của giai đoạn đó.">
        <DaiVanTimeline key={info.viewYear} chart={chart} base={base} query={query} />
      </Section>

      <Section id="nam-xem" title={`Năm ${info.viewYear} ${info.viewYearCanChi}`} note={`Bạn ${info.age} tuổi âm trong năm này. Đổi năm xem ở đầu trang để cập nhật.`}>
        <div className="grid gap-8 md:grid-cols-[1fr_1.6fr] md:gap-12">
          <div className="border-t border-ink pt-4">
            <p className="text-sm text-ink-3">Tiểu Hạn rơi vào</p>
            <p className="mt-1 font-serif text-2xl font-semibold">Cung {tieuHan.name}</p>
            <p className="mt-1 text-ink-2">{PALACE_TOPICS[tieuHan.name]}. Chính tinh: <Stars palace={tieuHan} />.</p>
          </div>
          <div className="border-t border-ink pt-4">
            <p className="text-sm text-ink-3">Sao lưu theo cung</p>
            <dl className="mt-1 divide-y divide-line">
              {annual.map((p) => (
                <div key={p.id} className="grid grid-cols-[7.5rem_1fr] gap-3 py-2 text-[0.9375rem]">
                  <dt className="font-medium">{p.name}</dt>
                  <dd>{p.annualStars.map((s) => s.name.replace('L.', 'Lưu ')).join(', ')}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Section>

      <Section id="tu-hoa" title="Tứ Hóa bản mệnh" note={`Bốn Hóa theo can ${info.yearCanChi.split(' ')[0]} của năm sinh, cho biết trọng tâm của lá số nằm ở những cung nào.`}>
        <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {natalHoa(chart).map((h) => (
            <div key={h.hoa} className="border-t border-ink py-4">
              <dt className="text-sm text-ink-3">{h.hoa} <span className="sr-only">, </span>{{ [HOA_NAMES[0]]: '· hanh thông', [HOA_NAMES[1]]: '· quyền chủ động', [HOA_NAMES[2]]: '· danh tiếng, học hỏi', [HOA_NAMES[3]]: '· vướng mắc cần gỡ' }[h.hoa]}</dt>
              <dd className="mt-1"><span className="font-serif text-xl font-semibold">{h.palace.name}</span><span className="block text-sm text-ink-2">theo {h.star}</span></dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="ngu-hanh" title="Ngũ hành quanh một cung" note="Đếm số sao theo ngũ hành tại một cung, hai cung tam hợp và cung xung chiếu. Đây là số lượng sao, không phải điểm tốt xấu.">
        <ElementBreakdown chart={chart} />
      </Section>

      <Section id="cac-cung" title="Mười hai cung" note="Xếp từ Mệnh theo thứ tự truyền thống.">
        <PalaceTable chart={chart} base={base} query={query} />
      </Section>

      <section className="mt-16 grid gap-6 bg-night p-6 text-[#f3ead9] md:grid-cols-[1.5fr_auto] md:items-center md:p-10">
        <div>
          <h2 className="text-2xl">Muốn hiểu các dữ kiện này nói gì?</h2>
          <p className="mt-2 max-w-prose leading-relaxed text-ash">Phần trên là kết quả tính theo quy tắc. Phần luận giải do AI diễn giải trên đúng lá số này, có dẫn sao và cung cho từng nhận định.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`${base}/luan-giai${query}`} className="btn btn-seal">Đọc luận giải</Link>
          <Link href={`${base}/hoi-dap${query}`} className="btn btn-night">Đặt câu hỏi</Link>
        </div>
      </section>
    </div>
  );
}

function PalaceTable({ chart, base, query }: { chart: Chart; base: string; query: string }) {
  const order = Object.keys(PALACE_TOPICS).map((name) => palaceByName(chart, name));
  const hoaAt = (p: Palace) => [...p.goodStars, ...p.badStars].filter((s) => (HOA_NAMES as readonly string[]).includes(s.name)).map((s) => s.name);
  return (
    <ul className="grid border-t border-ink lg:grid-cols-2 lg:gap-x-12">
      {order.map((p) => (
        <li key={p.id} className="border-b border-line">
          <Link href={`${base}/luan-giai/cung/${p.id}${query}`} className="group grid grid-cols-[7.5rem_1fr] gap-3 py-3.5">
            <span className="font-medium group-hover:text-seal">{p.name}{p.isThan && <span className="block text-xs font-normal text-seal">Thân cư</span>}</span>
            <span className="min-w-0">
              <span className="font-serif text-[1.0625rem] font-semibold"><Stars palace={p} /></span>
              <span className="block text-sm text-ink-3">{[PALACE_TOPICS[p.name], ...hoaAt(p), p.isTuan && 'Tuần', p.isTriet && 'Triệt'].filter(Boolean).join(' · ')}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
