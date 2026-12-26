import { palaceByName } from '../../core/analysis';
import { PALACE_TOPICS } from '../../core/constants';
import { DEEP_TOPICS, SELF_TOPICS, readingKey, resolveReading, type ReadingKind } from '../../core/readings';
import type { Chart } from '../../core/types';
import { Link } from '../../lib/router';
import type { Profile } from '../../services/profiles';
import { ReadingArticle } from './ReadingArticle';

const GROUPS: { slug: string; kind: ReadingKind; title: string; note: string }[] = [
  { slug: 'tong-luan', kind: 'holistic', title: 'Tổng luận', note: 'Bức tranh chung của cả lá số. Nên đọc trước.' },
  { slug: 'ban-than', kind: 'self', title: 'Thấu hiểu bản thân', note: 'Tính cách, công việc, tình cảm và từng giai đoạn.' },
  { slug: 'cung', kind: 'palace', title: 'Mười hai cung', note: 'Từng lĩnh vực đời sống theo cung.' },
  { slug: 'chuyen-sau', kind: 'deep', title: 'Chuyên sâu', note: 'Câu hỏi cụ thể theo chủ đề.' },
];

interface Props { profile: Profile; chart: Chart; base: string; query: string; kindSlug: string; topic: string }

export default function ReadingSection({ profile, chart, base, query, kindSlug, topic }: Props) {
  const group = GROUPS.find((g) => g.slug === (kindSlug || 'tong-luan'));
  const { viewYear } = chart.info;
  const href = (slug: string, t = '') => `${base}/luan-giai/${slug}${t ? `/${t}` : ''}${query}`;
  const saved = (kind: ReadingKind, t: string) => Boolean(profile.readings[readingKey({ kind, topic: t }, viewYear)]);
  const reading = group && resolveReading({ kind: group.kind, topic }, viewYear, (id) => chart.palaces.find((p) => p.id === id)!.name);

  return (
    <div className="shell pt-6">
      <nav aria-label="Nhóm luận giải" className="no-bar -mx-4 flex gap-1 overflow-x-auto px-4">
        {GROUPS.map((g) => (
          <Link key={g.slug} href={href(g.slug)} aria-current={g === group ? 'page' : undefined}
            className={`flex min-h-11 items-center whitespace-nowrap rounded-[3px] px-3.5 text-[0.9375rem] ${g === group ? 'bg-ink font-medium text-paper' : 'text-ink-2 hover:bg-wash'}`}>
            {g.title}
          </Link>
        ))}
      </nav>

      {!group || (topic && !reading) ? (
        <p className="py-16">Không có chủ đề này. <Link className="link" href={href('tong-luan')}>Về Tổng luận</Link></p>
      ) : reading ? (
        <ReadingArticle
          key={readingKey({ kind: group.kind, topic }, viewYear)}
          profile={profile} chart={chart} request={{ kind: group.kind, topic }} reading={reading}
          back={topic ? { href: href(group.slug), label: group.title } : null}
          palaceHref={(id) => href('cung', id)}
          intro={group.kind === 'holistic' ? group.note : undefined}
        />
      ) : (
        <div className="pt-8">
          <h2 className="text-3xl">{group.title}</h2>
          <p className="mt-2 text-ink-2">{group.note}</p>
          {group.kind === 'palace' && (
            <ul className="mt-6 grid border-t border-ink md:grid-cols-2 md:gap-x-12">
              {Object.entries(PALACE_TOPICS).map(([name, about]) => {
                const p = palaceByName(chart, name);
                return <TopicRow key={p.id} href={href('cung', p.id)} title={`Cung ${name}`} note={`${about}. ${p.mainStars.map((s) => s.name).join(', ') || 'Vô Chính Diệu'}.`} saved={saved('palace', p.id)} />;
              })}
            </ul>
          )}
          {group.kind === 'self' && (
            <ul className="mt-6 grid border-t border-ink md:grid-cols-2 md:gap-x-12">
              {SELF_TOPICS.map((t) => {
                const r = resolveReading({ kind: 'self', topic: t.id }, viewYear, String)!;
                return <TopicRow key={t.id} href={href('ban-than', t.id)} title={r.title} note={r.questions.join(' · ')} saved={saved('self', t.id)} />;
              })}
            </ul>
          )}
          {group.kind === 'deep' && (
            <div className="mt-6 border-t border-ink">
              {DEEP_TOPICS.map((t) => {
                const done = t.questions.filter((_, i) => saved('deep', `${t.id}.${i}`)).length;
                return (
                  <details key={t.id} className="group border-b border-line" name="chuyen-sau">
                    <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
                      <span className="font-serif text-lg font-semibold group-open:text-seal">{t.title}</span>
                      <span className="shrink-0 text-sm text-ink-3">{done ? `${done} đã lưu · ` : ''}{t.questions.length} câu hỏi</span>
                    </summary>
                    <ul className="pb-4">
                      {t.questions.map((q, i) => (
                        <li key={q}>
                          <Link href={href('chuyen-sau', `${t.id}.${i}`)} className="flex min-h-11 items-center justify-between gap-4 py-2 text-ink-2 hover:text-seal">
                            <span>{q}</span>{saved('deep', `${t.id}.${i}`) && <SavedTag />}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const SavedTag = () => <span className="shrink-0 text-xs font-medium text-moc">Đã lưu</span>;

function TopicRow({ href, title, note, saved }: { href: string; title: string; note: string; saved: boolean }) {
  return (
    <li className="border-b border-line">
      <Link href={href} className="group block py-4">
        <span className="flex items-baseline justify-between gap-4">
          <span className="font-serif text-lg font-semibold group-hover:text-seal">{title}</span>{saved && <SavedTag />}
        </span>
        <span className="mt-0.5 block text-sm leading-relaxed text-ink-3">{note}</span>
      </Link>
    </li>
  );
}
