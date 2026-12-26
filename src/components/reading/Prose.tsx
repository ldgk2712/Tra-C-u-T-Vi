import Markdown from 'react-markdown';
import { linkCitations } from '../../core/citations';
import type { Chart } from '../../core/types';
import { Link } from '../../lib/router';

/** Hiển thị văn bản AI. Căn cứ khớp lá số thành nhãn bấm được; căn cứ sai bị gạch và nói rõ. */
export function Prose({ chart, text, palaceHref, compact = false }: { chart: Chart; text: string; palaceHref: (id: string) => string; compact?: boolean }) {
  return (
    <div className={`reading ${compact ? 'compact' : ''}`}>
      <Markdown
        disallowedElements={['img']}
        components={{
          h1: 'h2',
          a: ({ href, children }) => {
            const cung = /^#cung-(\d+)$/.exec(href ?? '');
            if (cung) {
              const palace = chart.palaces[Number(cung[1])];
              return <Link className="cite" href={palaceHref(palace.id)} title={`Khớp lá số: cung ${palace.name}`}>{children}</Link>;
            }
            if (href === '#sai') return <span className="cite cite-bad" title="Không khớp với lá số, hãy bỏ qua căn cứ này">{children}<span className="sr-only"> (không khớp lá số)</span></span>;
            return <>{children}</>;
          },
        }}
      >
        {linkCitations(chart, text)}
      </Markdown>
    </div>
  );
}
