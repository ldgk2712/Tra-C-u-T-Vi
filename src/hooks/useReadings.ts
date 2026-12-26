import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import type { CentralInfo } from '../data/mockData';
import { readableError } from '../lib/aiPayload';
import { db } from '../lib/firebase';

type Analyses = NonNullable<CentralInfo['analyses']>;
export type ReadingKind = 'holistic' | 'palaces' | 'self' | 'deep';
export type ReadingStatus = 'loading' | { error: string };

const slot = (kind: ReadingKind, key: string) => (kind === 'holistic' ? 'holistic' : `${kind}:${key}`);

const getText = (analyses: Analyses, kind: ReadingKind, key: string) =>
  kind === 'holistic' ? analyses.holistic : analyses[kind]?.[key];

/**
 * Giữ kết quả luận giải của lá số đang mở, để chuyển màn hình không gọi lại AI.
 * Lưu Firestore với đúng các khóa cũ: analyses.{holistic,palaces,self,deep}.
 */
export function useReadings(chartKey: string, initial: Analyses | undefined, docId: string | undefined, viewYear: string) {
  const [analyses, setAnalyses] = useState<Analyses>(initial ?? {});
  const [statuses, setStatuses] = useState<Record<string, ReadingStatus | undefined>>({});
  const [years, setYears] = useState<Record<string, string>>({});
  const current = useRef({ chartKey, docId });
  const busy = useRef(new Set<string>());

  current.current = { chartKey, docId };

  useEffect(() => {
    setAnalyses(initial ?? {});
    setStatuses({});
    setYears({});
    busy.current.clear();
    // Chỉ đặt lại khi mở lá số khác.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartKey]);

  const run = useCallback(async (kind: ReadingKind, key: string, request: () => Promise<string | undefined>) => {
    const id = slot(kind, key);
    if (busy.current.has(id)) return;
    busy.current.add(id);
    const startedFor = current.current.chartKey;
    let startedDoc = current.current.docId;
    const stillOpen = () => current.current.chartKey === startedFor;
    setStatuses((prev) => ({ ...prev, [id]: 'loading' }));
    try {
      const text = await request();
      if (!text) throw new Error('empty response');
      if (stillOpen()) {
        startedDoc = current.current.docId;
        setAnalyses((prev) => (kind === 'holistic'
          ? { ...prev, holistic: text }
          : { ...prev, [kind]: { ...prev[kind], [key]: text } }));
        setYears((prev) => ({ ...prev, [id]: viewYear }));
        setStatuses((prev) => ({ ...prev, [id]: undefined }));
      }
      if (startedDoc) {
        const field = kind === 'holistic' ? 'analyses.holistic' : `analyses.${kind}.${key}`;
        try {
          await updateDoc(doc(db, 'horoscopes', startedDoc), { [field]: text });
        } catch (error) {
          console.error('Error saving analysis to Firestore', error);
        }
      }
    } catch (error) {
      console.error('Lỗi phân tích:', error);
      if (stillOpen()) setStatuses((prev) => ({ ...prev, [id]: { error: readableError(error) } }));
    } finally {
      if (stillOpen()) busy.current.delete(id);
    }
  }, [viewYear]);

  return {
    analyses,
    run,
    text: (kind: ReadingKind, key = '') => getText(analyses, kind, key),
    status: (kind: ReadingKind, key = '') => statuses[slot(kind, key)],
    /** Năm xem lúc bài được viết; chỉ biết với bài viết trong phiên này. */
    writtenFor: (kind: ReadingKind, key = '') => years[slot(kind, key)],
  };
}

export type Readings = ReturnType<typeof useReadings>;
