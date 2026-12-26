import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { HOURS } from '../../src/core/constants';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';

let env: RulesTestEnvironment;
const an = () => env.authenticatedContext('an', { email: 'an@example.com' }).firestore();
const binh = () => env.authenticatedContext('binh', { email: 'binh@example.com' }).firestore();
const guest = () => env.unauthenticatedContext().firestore();

const valid = { uid: 'an', name: 'Tôi', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: '2026', createdAt: '2026-01-01T00:00:00.000Z', analyses: { v2: {} } };
/** Bản ghi đúng kiểu phiên bản trước đã lưu. */
const old = { uid: 'an', name: 'Cũ', dob: '15/05/1990', hour: 'Giờ Thìn', gender: 'Nam', viewYear: 'Năm xem 2026', createdAt: '2025-01-01T00:00:00.000Z' };

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-astrotuvi', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'horoscopes/a'), valid);
    await setDoc(doc(c.firestore(), 'horoscopes/old'), old);
    await setDoc(doc(c.firestore(), 'users/an'), { uid: 'an', email: 'an@example.com' });
  });
});
after(() => env.cleanup());

test('chủ sở hữu đọc, liệt kê, sửa và xóa được hồ sơ của mình', async () => {
  await assertSucceeds(getDoc(doc(an(), 'horoscopes/a')));
  await assertSucceeds(getDocs(query(collection(an(), 'horoscopes'), where('uid', '==', 'an'))));
  await assertSucceeds(updateDoc(doc(an(), 'horoscopes/a'), { name: 'Tên mới', dob: '1991-01-02', hour: 'ty', gender: 'Nữ giới', analyses: {} }));
  await assertSucceeds(deleteDoc(doc(an(), 'horoscopes/a')));
});

test('người khác và khách không đọc, sửa hay xóa được', async () => {
  for (const db of [binh(), guest()]) {
    await assertFails(getDoc(doc(db, 'horoscopes/a')));
    await assertFails(getDocs(collection(db, 'horoscopes')));
    await assertFails(getDocs(query(collection(db, 'horoscopes'), where('uid', '==', 'an'))));
    await assertFails(updateDoc(doc(db, 'horoscopes/a'), { name: 'x' }));
    await assertFails(deleteDoc(doc(db, 'horoscopes/a')));
    await assertFails(getDoc(doc(db, 'users/an')));
  }
});

test('chỉ tạo được hồ sơ hợp lệ đứng tên mình', async () => {
  await assertSucceeds(setDoc(doc(an(), 'horoscopes/new'), valid));
  for (const h of HOURS) await assertSucceeds(setDoc(doc(an(), `horoscopes/${h.key}`), { ...valid, hour: h.key }));
  await assertFails(setDoc(doc(guest(), 'horoscopes/g'), valid));
  await assertFails(setDoc(doc(binh(), 'horoscopes/b'), valid));
  const bad: Record<string, unknown>[] = [
    { name: '' }, { name: 'x'.repeat(101) }, { name: 5 }, { dob: '15/05/1990' }, { dob: '1990-13-01' }, { hour: 'Thìn' },
    { gender: 'khác' }, { analyses: 'x' }, { admin: true }, { createdAt: 5 }, { viewYear: 2026 },
  ];
  for (const [i, change] of bad.entries()) await assertFails(setDoc(doc(an(), `horoscopes/bad${i}`), { ...valid, ...change }));
  const { hour: _hour, ...missing } = valid;
  await assertFails(setDoc(doc(an(), 'horoscopes/missing'), missing));
});

test('không đổi được chủ sở hữu, ngày tạo hay thêm trường lạ', async () => {
  for (const change of [{ uid: 'binh' }, { uid: deleteField() }, { createdAt: '2020' }, { admin: true }, { dob: 'x' }, { analyses: 1 }]) {
    await assertFails(updateDoc(doc(an(), 'horoscopes/a'), change));
  }
});

test('bản ghi cũ vẫn đọc, thêm bài luận và chuyển sang định dạng mới được', async () => {
  await assertSucceeds(getDoc(doc(an(), 'horoscopes/old')));
  await assertSucceeds(updateDoc(doc(an(), 'horoscopes/old'), { 'analyses.v2.holistic____2026': { text: 'a', at: 'b' } }));
  await assertSucceeds(updateDoc(doc(an(), 'horoscopes/old'), { name: 'Mới', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới' }));
});

test('users: email phải khớp tài khoản đăng nhập', async () => {
  await assertSucceeds(setDoc(doc(binh(), 'users/binh'), { uid: 'binh', email: 'binh@example.com' }));
  await assertFails(setDoc(doc(binh(), 'users/binh'), { uid: 'binh', email: 'an@example.com' }));
  await assertFails(setDoc(doc(binh(), 'users/an'), { uid: 'binh', email: 'binh@example.com' }));
});

test('mọi đường dẫn khác đều bị từ chối', async () => {
  await assertFails(getDoc(doc(an(), 'other/x')));
  await assertFails(setDoc(doc(an(), 'other/x'), { a: 1 }));
  // Kho bài luận và hàng đợi chỉ máy chủ được dùng.
  for (const name of ['aiCache', 'aiJobs', 'aiSettings']) {
    await assertFails(getDoc(doc(an(), `${name}/x`)));
    await assertFails(getDocs(collection(an(), name)));
    await assertFails(setDoc(doc(an(), `${name}/x`), { text: 'giả' }));
  }
});
