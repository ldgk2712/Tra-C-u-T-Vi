import { useEffect, useState } from 'react';
import { BirthForm } from '../components/BirthForm';
import { SkyDisc } from '../components/home/SkyDisc';
import { ProfileRow } from '../components/ProfileRow';
import { useAuth } from '../contexts/AuthContext';
import { useProfiles } from '../contexts/ProfilesContext';
import { useToast } from '../contexts/ToastContext';
import { normalizeCanChi, parseCanChi } from '../core/canChi';
import { HOURS } from '../core/constants';
import { toLunar } from '../core/lunar';
import type { CalendarDate, HourKey } from '../core/types';
import { Link, navigate, useAnchor } from '../lib/router';
import { useTitle } from '../lib/useTitle';
import { SAMPLE_ID, type ProfileInput } from '../services/profiles';
import { getYearCanChi } from '@dqcai/vn-lunar';

function currentMoment(): { solar: CalendarDate; hour: HourKey } {
  const now = new Date();
  return {
    solar: { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() },
    hour: HOURS[Math.floor((now.getHours() + 1) / 2) % 12].key,
  };
}

const STEPS = [
  { title: 'Lập lá số', text: 'Ngày giờ sinh được đổi sang âm lịch rồi an sao theo quy tắc cố định. Cùng một ngày giờ luôn cho cùng một lá số.', href: `/la-so/${SAMPLE_ID}/thien-ban`, link: 'Xem 12 cung của lá số mẫu' },
  { title: 'Hiểu điều quan trọng trước', text: 'Mệnh, Thân, tương quan Mệnh – Cục và Đại Vận hiện tại được đặt lên đầu, kèm giải thích ngắn cho người mới.', href: `/la-so/${SAMPLE_ID}`, link: 'Xem phần tổng quan' },
  { title: 'Đọc luận giải có căn cứ', text: 'AI diễn giải trên đúng lá số của bạn. Mỗi nhận định dẫn sao và cung, và được đối chiếu lại với lá số.', href: `/la-so/${SAMPLE_ID}/luan-giai`, link: 'Xem các chủ đề luận giải' },
];

export function HomePage() {
  useTitle('');
  useAnchor();
  const { user } = useAuth();
  const { profiles, create } = useProfiles();
  const toast = useToast();
  const [now, setNow] = useState(currentMoment);
  const [input, setInput] = useState<{ solar: CalendarDate | null; hour: HourKey | null }>({ solar: null, hour: null });

  useEffect(() => {
    const timer = setInterval(() => setNow(currentMoment()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const touched = input.solar !== null || input.hour !== null;
  const solar = touched ? input.solar : now.solar;
  const hourKey = touched ? input.hour : now.hour;
  const lunar = solar && toLunar(solar);
  const year = lunar && normalizeCanChi(getYearCanChi(lunar.year));
  const hourBranch = hourKey ? HOURS.findIndex((h) => h.key === hourKey) : null;

  const submit = async (value: ProfileInput) => {
    const { profile, cloudFailed } = await create(value);
    if (cloudFailed) toast('Chưa lưu được lên tài khoản. Lá số tạm lưu trên trình duyệt này.', 'error');
    navigate(`/la-so/${profile.id}`);
  };

  return (
    <>
      <section className="overflow-hidden bg-night text-[#f3ead9]">
        <div className="shell grid gap-x-12 gap-y-8 pb-14 pt-6 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:pb-20 lg:pt-10">
          <div className="lg:col-start-1">
            <h1 className="text-[clamp(2.1rem,7vw,3.25rem)] leading-[1.12] sm:whitespace-nowrap">Đọc lá số Tử Vi,<br /> hiểu từng căn cứ</h1>
            <p className="mt-4 max-w-md leading-relaxed text-ash">
              Nhập ngày giờ sinh để xem 12 cung, Đại Vận và sao lưu từng năm. Miễn phí, không cần đăng nhập.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-[24rem] max-lg:-mb-8 max-lg:aspect-[1/0.64] max-lg:overflow-hidden sm:max-w-[34rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-none lg:self-center">
            <div className="lg:-mr-24 xl:-mr-12">
              <SkyDisc
                hourBranch={hourBranch}
                yearBranch={year ? parseCanChi(year).branch : null}
                title={year ? `Năm ${year}` : 'Thiên bàn'}
                lines={[
                  lunar ? `${lunar.day} tháng ${lunar.month}${lunar.leap ? ' nhuận' : ''} âm lịch` : 'Chờ ngày sinh',
                  hourBranch !== null ? `${touched ? 'Giờ' : 'Lúc này, giờ'} ${HOURS[hourBranch].branch}` : 'Chờ giờ sinh',
                ]}
              />
            </div>
          </div>
          <div className="relative rounded-[4px] bg-paper p-5 text-ink sm:p-7 lg:col-start-1" id="lap-la-so">
            <BirthForm
              submitLabel="Lập lá số" busyLabel="Đang lập lá số…" onSubmit={submit} onPreview={setInput}
              footer={
                <p className="text-xs leading-relaxed text-ink-3">
                  {user ? 'Lá số sẽ được lưu vào tài khoản của bạn.' : 'Lá số được lưu trên trình duyệt này; đăng nhập nếu muốn mở ở thiết bị khác.'}{' '}
                  Chưa muốn nhập? <Link className="link" href={`/la-so/${SAMPLE_ID}`}>Mở lá số mẫu</Link>.
                </p>
              }
            />
          </div>
        </div>
      </section>

      {profiles.length > 0 && (
        <section className="shell pt-14" aria-labelledby="gan-day">
          <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-3">
            <h2 id="gan-day" className="text-2xl">Lá số gần đây</h2>
            <Link className="link text-sm" href="/ho-so">Quản lý {profiles.length} hồ sơ</Link>
          </div>
          <ul className="divide-y divide-line">{profiles.slice(0, 4).map((p) => <ProfileRow key={p.id} profile={p} />)}</ul>
        </section>
      )}

      <section className="shell pt-16" aria-labelledby="cach-dung">
        <h2 id="cach-dung" className="max-w-xl text-3xl">Từ ngày giờ sinh đến một bài đọc có thể kiểm chứng</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t border-ink pt-4">
              <h3 className="text-xl"><span className="mr-2 text-seal">{i + 1}.</span>{step.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-2">{step.text}</p>
              <Link className="link mt-3 inline-block text-sm" href={step.href}>{step.link}</Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="shell pt-16">
        <div className="grid gap-6 bg-wash p-6 md:grid-cols-[1fr_1.4fr] md:p-10">
          <h2 className="text-2xl">Phần nào là tính toán, phần nào là diễn giải?</h2>
          <div className="space-y-3 leading-relaxed text-ink-2">
            <p>Vị trí sao, Can Chi, Cục, Đại Vận và sao lưu được <strong className="font-semibold text-ink">tính theo quy tắc</strong>, không có AI tham gia.</p>
            <p>Bài luận và hỏi đáp là <strong className="font-semibold text-ink">diễn giải của AI</strong>, luôn được gắn nhãn riêng. Trang này không chấm điểm vận mệnh và không vẽ biểu đồ dự báo.</p>
            <Link className="link inline-block" href="/phuong-phap">Đọc về phương pháp và giới hạn</Link>
          </div>
        </div>
      </section>
    </>
  );
}
