import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import type { CentralInfo } from '../data/mockData';
import { db } from '../lib/firebase';

export type Analyses = NonNullable<CentralInfo['analyses']>;

export interface Horoscope {
  id: string;
  name: string;
  dob: string;
  hour: string;
  gender: string;
  viewYear: string;
  analyses?: CentralInfo['analyses'];
  createdAt?: string;
  uid?: string;
}

/** Danh sách lá số đã lưu của người đang đăng nhập. */
export function useHoroscopes() {
  const { user } = useAuth();
  const [items, setItems] = useState<Horoscope[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'ready'>('idle');

  // Chỉ nhận kết quả của lần tải mới nhất, để danh sách của tài khoản trước không đè lên tài khoản sau.
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    if (!user) {
      setItems([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    try {
      const q = query(collection(db, 'horoscopes'), where('uid', '==', user.uid), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      if (request !== latest.current) return;
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Horoscope));
      setStatus('ready');
    } catch (error) {
      if (request !== latest.current) return;
      console.error('Error fetching saved horoscopes', error);
      setStatus('error');
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const remove = async (id: string) => {
    await deleteDoc(doc(db, 'horoscopes', id));
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  /** Ghi bài luận giải vừa lưu vào danh sách, để mở lại lá số không phải gọi AI lần nữa. */
  const patchAnalyses = useCallback((id: string, merge: (prev: Analyses) => Analyses) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, analyses: merge(item.analyses ?? {}) } : item)));
  }, []);

  return { items, status, reload: load, remove, patchAnalyses };
}
