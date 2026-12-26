import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BirthForm } from '../components/BirthForm';
import { ProfileRow } from '../components/ProfileRow';
import { Dialog } from '../components/ui/Dialog';
import { Notice } from '../components/ui/States';
import { useAuth } from '../contexts/AuthContext';
import { useProfiles } from '../contexts/ProfilesContext';
import { useToast } from '../contexts/ToastContext';
import { Link } from '../lib/router';
import { useTitle } from '../lib/useTitle';
import { SAMPLE_ID, type Profile } from '../services/profiles';

/** Bỏ dấu để "khanh" tìm được "Khánh". */
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

export default function LibraryPage() {
  useTitle('Hồ sơ');
  const { user, signIn } = useAuth();
  const { profiles, status, reload, update, remove, moveToAccount } = useProfiles();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);

  const localCount = profiles.filter((p) => p.source === 'local').length;
  const shown = useMemo(() => {
    const words = plain(search).split(/\s+/).filter(Boolean);
    return profiles.filter((p) => words.every((w) => plain(`${p.name} ${p.dob} ${p.dob.split('-').reverse().join('/')}`).includes(w)));
  }, [profiles, search]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting);
      toast(`Đã xóa hồ sơ ${deleting.name}.`);
      setDeleting(null);
    } catch {
      toast('Chưa xóa được. Vui lòng thử lại.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const move = async () => {
    setBusy(true);
    try {
      const count = await moveToAccount();
      toast(`Đã chuyển ${count} hồ sơ vào tài khoản.`);
    } catch {
      toast('Chưa chuyển hết được. Những hồ sơ còn lại vẫn nằm trên trình duyệt này.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shell pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Hồ sơ</h1>
          <p className="mt-2 text-ink-2">{user ? `Đang đăng nhập: ${user.email}` : 'Hồ sơ đang lưu trên trình duyệt này.'}</p>
        </div>
        <Link href="/#lap-la-so" className="btn btn-seal">Lập lá số mới</Link>
      </div>

      <div className="mt-6 space-y-3">
        {!user && localCount > 0 && (
          <Notice>
            Xóa dữ liệu trình duyệt sẽ mất các hồ sơ này.{' '}
            <button type="button" className="link" onClick={() => signIn().catch((e: Error) => toast(e.message, 'error'))}>Đăng nhập</button> để giữ lâu dài và mở ở thiết bị khác.
          </Notice>
        )}
        {user && localCount > 0 && (
          <Notice title={`${localCount} hồ sơ chỉ có trên trình duyệt này`}>
            <button type="button" disabled={busy} className="btn btn-line mt-2" onClick={move}>{busy ? 'Đang chuyển…' : 'Chuyển vào tài khoản'}</button>
          </Notice>
        )}
        {status === 'error' && (
          <Notice tone="error" title="Không tải được hồ sơ trong tài khoản">
            Kiểm tra kết nối mạng rồi <button type="button" className="link" onClick={reload}>thử lại</button>.
          </Notice>
        )}
      </div>

      {profiles.length > 0 && (
        <label className="relative mt-8 block max-w-sm">
          <span className="sr-only">Tìm theo tên hoặc ngày sinh</span>
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
          <input type="search" className="field !pl-10" placeholder="Tìm theo tên hoặc ngày sinh" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      )}

      {status === 'loading' ? (
        <div className="mt-8 space-y-px" role="status" aria-label="Đang tải hồ sơ">
          {[0, 1, 2].map((i) => <div key={i} className="animate-blink h-16 bg-wash" />)}
        </div>
      ) : profiles.length === 0 ? (status !== 'error' && (
        <div className="mt-8 border-y border-line py-14">
          <h2 className="text-2xl">Chưa có lá số nào</h2>
          <p className="mt-2 max-w-prose text-ink-2">Lập lá số đầu tiên từ ngày giờ sinh, hoặc xem trước với lá số mẫu.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-ink">Lập lá số</Link>
            <Link href={`/la-so/${SAMPLE_ID}`} className="btn btn-line">Mở lá số mẫu</Link>
          </div>
        </div>
      )) : shown.length === 0 ? (
        <p className="mt-8 border-y border-line py-10 text-ink-2">
          Không có hồ sơ khớp với “{search}”. <button type="button" className="link" onClick={() => setSearch('')}>Xóa tìm kiếm</button>
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {shown.map((p) => <ProfileRow key={p.id} profile={p} onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />)}
        </ul>
      )}

      {editing && (
        <Dialog title="Sửa hồ sơ" onClose={() => setEditing(null)}>
          <BirthForm
            initial={editing} submitLabel="Lưu thay đổi" busyLabel="Đang lưu…"
            onSubmit={async (input) => {
              await update(editing, input).catch(() => { throw new Error('Chưa lưu được thay đổi. Vui lòng thử lại.'); });
              setEditing(null);
              toast('Đã lưu thay đổi.');
            }}
            footer={Object.keys(editing.readings).length > 0 && (
              <p className="text-xs text-ink-3">Đổi ngày, giờ hoặc giới tính sẽ tạo ra lá số khác, nên {Object.keys(editing.readings).length} bài luận đã lưu của hồ sơ này sẽ bị xóa.</p>
            )}
          />
        </Dialog>
      )}

      {deleting && (
        <Dialog title="Xóa hồ sơ?" onClose={() => setDeleting(null)}>
          <p className="leading-relaxed">Hồ sơ <strong>{deleting.name}</strong> và {Object.keys(deleting.readings).length} bài luận đã lưu sẽ bị xóa vĩnh viễn.</p>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className="btn btn-line" onClick={() => setDeleting(null)}>Giữ lại</button>
            <button type="button" className="btn btn-seal" disabled={busy} onClick={confirmDelete}>{busy ? 'Đang xóa…' : 'Xóa hồ sơ'}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
