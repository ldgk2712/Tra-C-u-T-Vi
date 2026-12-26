import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, FieldPath, updateDoc } from 'firebase/firestore';
import { readableError } from '../lib/aiPayload';
import { db } from '../lib/firebase';
import type { Analyses } from './useHoroscopes';

export type ReadingKind = 'holistic' | 'palaces' | 'self' | 'deep';
export type ReadingStatus = 'loading' | { error: string };

const slot = (kind: ReadingKind, key: string) => (kind === 'holistic' ? 'holistic' : `${kind}:${key}`);

const getText = (analyses: Analyses, kind: ReadingKind, key: string) =>
  kind === 'holistic' ? analyses.holistic : analyses[kind]?.[key];

interface Saved { kind: ReadingKind; key: string; text: string }

const withReading = ({ kind, key, text }: Saved) => (prev: Analyses): Analyses =>
  (kind === 'holistic' ? { ...prev, holistic: text } : { ...prev, [kind]: { ...prev[kind], [key]: text } });

/**
 * Giữ kết quả luận giải của lá số đang mở, để chuyển màn hình không gọi lại AI.
 * Lưu Firestore với đúng các khóa cũ: analyses.{holistic,palaces,self,deep}.
 */
export function useReadings(chartKey: string, initial: Analyses | undefined, docId: string | undefined, viewYear: string, onSaved: (docId: string, merge: (prev: Analyses) => Analyses) => void) {
  const [analyses, setAnalyses] = useState<Analyses>(initial ?? {});
  const [statuses, setStatuses] = useState<Record<string, ReadingStatus | undefined>>({});
  const [years, setYears] = useState<Record<string, string>>({});
  const current = useRef({ chartKey, docId });
  const busy = useRef(new Set<string>());

  /** Bài viết xong trước khi lá số có id trên Firestore, chờ ghi theo từng lá số. */
  const unsaved = useRef(new Map<string, Saved[]>());
  const docIds = useRef(new Map<string, string>());

  current.current = { chartKey, docId };
  if (docId) docIds.current.set(chartKey, docId);

  const persist = useCallback(async (id: string, saved: Saved) => {
    // Cập nhật danh sách trước: khi mất mạng, Firestore giữ lệnh ghi lại và không trả lời ngay.
    onSaved(id, withReading(saved));
    try {
      // FieldPath để khóa có dấu "/" hoặc "." vẫn ghi được; đường dẫn khóa không đổi.
      const field = saved.kind === 'holistic' ? new FieldPath('analyses', 'holistic') : new FieldPath('analyses', saved.kind, saved.key);
      await updateDoc(doc(db, 'horoscopes', id), field, saved.text);
    } catch (error) {
      console.error('Error saving analysis to Firestore', error);
    }
  }, [onSaved]);

  /** Gọi khi lá số vừa lưu xong, để ghi nốt các bài đã viết trong lúc chờ. */
  const attachDoc = useCallback((key: string, id: string) => {
    docIds.current.set(key, id);
    unsaved.current.get(key)?.forEach((saved) => void persist(id, saved));
    unsaved.current.delete(key);
  }, [persist]);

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
    const stillOpen = () => current.current.chartKey === startedFor;
    setStatuses((prev) => ({ ...prev, [id]: 'loading' }));
    try {
      const text = await request();
      if (!text) throw new Error('empty response');
      const saved = { kind, key, text };
      if (stillOpen()) {
        setAnalyses(withReading(saved));
        setYears((prev) => ({ ...prev, [id]: viewYear }));
        setStatuses((prev) => ({ ...prev, [id]: undefined }));
      }
      const startedDoc = docIds.current.get(startedFor);
      if (startedDoc) void persist(startedDoc, saved);
      else unsaved.current.set(startedFor, [...(unsaved.current.get(startedFor) ?? []), saved]);
    } catch (error) {
      console.error('Lỗi phân tích:', error);
      if (stillOpen()) setStatuses((prev) => ({ ...prev, [id]: { error: readableError(error) } }));
    } finally {
      if (stillOpen()) busy.current.delete(id);
    }
  }, [viewYear, persist]);

  return {
    analyses,
    run,
    attachDoc,
    text: (kind: ReadingKind, key = '') => getText(analyses, kind, key),
    status: (kind: ReadingKind, key = '') => statuses[slot(kind, key)],
    /** Năm xem lúc bài được viết; chỉ biết với bài viết trong phiên này. */
    writtenFor: (kind: ReadingKind, key = '') => years[slot(kind, key)],
  };
}

export type Readings = ReturnType<typeof useReadings>;
