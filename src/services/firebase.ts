/** Nạp động qua import() để người chưa đăng nhập không phải tải Firebase ngay từ đầu. */
import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, connectAuthEmulator, getAuth, signInWithCredential } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite';
import config from '../../firebase-applet-config.json';

/** Chỉ bật khi chạy thử với Firebase Emulator; bản build thường loại bỏ toàn bộ nhánh này. */
const EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR === '1';

const app = initializeApp(EMULATOR ? { ...config, projectId: 'demo-astrotuvi' } : config);
export const auth = getAuth(app);
export const db = EMULATOR ? getFirestore(app) : getFirestore(app, config.firestoreDatabaseId);

if (EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  // Kiểm thử đăng nhập không qua cửa sổ Google thật.
  Object.assign(window, {
    emulatorSignIn: (sub: string) => signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub, email: `${sub}@example.com`, email_verified: true }))),
  });
}

export { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
