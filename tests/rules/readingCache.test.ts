import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firestoreCache } from '../../server/readingCache';
import { firestore } from '../../server/firestore';

test('kho bài luận trong Firestore: ghi, đọc lại, hết hạn sau 180 ngày', async () => {
  let time = Date.now();
  const cache = firestoreCache(firestore({ projectId: 'demo-kho', databaseId: '(default)', env: { FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' } })('aiCache'), () => time);
  const key = `t${time}`;
  assert.equal(await cache.get(key), null);
  await cache.set(key, { text: 'Bài luận có dấu', model: 'm' });
  assert.deepEqual(await cache.get(key), { text: 'Bài luận có dấu', model: 'm' });
  time += 181 * 86_400_000;
  assert.equal(await cache.get(key), null);
});
