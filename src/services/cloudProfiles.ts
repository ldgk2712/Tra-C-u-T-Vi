import { FieldPath, collection, deleteDoc, deleteField, doc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore/lite';
import { db } from './firebase';
import { readReadings, type Profile, type ProfileInput, type SavedReading } from './profiles';

const NAME = 'horoscopes';

export async function listCloud(uid: string): Promise<Profile[]> {
  const snapshot = await getDocs(query(collection(db, NAME), where('uid', '==', uid)));
  return snapshot.docs
    .map((d): Profile => {
      const data = d.data();
      const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
      const viewYear = Number(/\d{4}/.exec(String(data.viewYear))?.[0]) || new Date().getFullYear();
      return {
        id: d.id, source: 'cloud', name: data.name ?? '', dob: data.dob ?? '', hour: data.hour, gender: data.gender, createdAt,
        readings: readReadings(data.analyses, viewYear, createdAt),
      };
    })
    // Sắp xếp tại chỗ để không phụ thuộc composite index.
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createCloud(uid: string, input: ProfileInput, readings: Record<string, SavedReading> = {}): Promise<Profile> {
  const ref = doc(collection(db, NAME));
  const createdAt = new Date().toISOString();
  await setDoc(ref, { uid, ...input, viewYear: String(new Date().getFullYear()), createdAt, analyses: { v2: readings } });
  return { ...input, id: ref.id, source: 'cloud', createdAt, readings };
}

export async function updateCloud(id: string, input: ProfileInput, clearReadings: boolean) {
  await updateDoc(doc(db, NAME, id), { ...input, ...(clearReadings ? { analyses: {} } : {}) });
}

export const removeCloud = (id: string) => deleteDoc(doc(db, NAME, id));

export async function saveCloudReading(id: string, key: string, reading: SavedReading, dropped: string[]) {
  const path = (k: string) => new FieldPath('analyses', 'v2', k);
  await updateDoc(doc(db, NAME, id), path(key), reading, ...dropped.flatMap((k) => [path(k), deleteField()]));
}
