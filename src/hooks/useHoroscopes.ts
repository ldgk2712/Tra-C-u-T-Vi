import { useCallback, useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import type { CentralInfo } from '../data/mockData';
import { db } from '../lib/firebase';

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

  const load = useCallback(async () => {
    if (!user) {
      setItems([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    try {
      const q = query(collection(db, 'horoscopes'), where('uid', '==', user.uid), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Horoscope));
      setStatus('ready');
    } catch (error) {
      console.error('Error fetching saved horoscopes', error);
      setStatus('error');
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const remove = async (id: string) => {
    await deleteDoc(doc(db, 'horoscopes', id));
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return { items, status, reload: load, remove };
}
