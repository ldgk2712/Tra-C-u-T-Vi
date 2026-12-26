import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firestore, type Fields } from '../../server/firestore';
// Dự án riêng, vì firestore.test.ts xóa sạch dữ liệu của demo-astrotuvi giữa các bài thử chạy song song.

test('tài liệu máy chủ trong Firestore: kiểu dữ liệu, tranh chấp ghi, truy vấn', async () => {
  const docs = firestore({ projectId: 'demo-kho', databaseId: '(default)', env: { FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' } })<Fields>(`thu${Date.now()}`);
  const data = { status: 'queued', at: 1, big: 1_800_000_000_000, flag: true, when: new Date(0), text: 'Có dấu' };
  assert.equal(await docs.put('a', data, null), true);
  assert.equal(await docs.put('a', data, null), false, 'đã tồn tại');
  const read = (await docs.get('a'))!;
  assert.deepEqual(read.data, data);
  assert.equal(await docs.put('a', { ...data, at: 3 }, read.version), true);
  assert.equal(await docs.put('a', { ...data, at: 9 }, read.version), false, 'người khác vừa sửa');
  await docs.put('b', { ...data, status: 'done', at: 2 });
  assert.deepEqual((await docs.where('status', ['queued', 'review'], 10)).map((d) => d.data.at), [3]);
  assert.deepEqual((await docs.latest('at', 10)).map((d) => d.data.at), [3, 2]);
  assert.equal(await docs.get('khong-co'), null);
});
