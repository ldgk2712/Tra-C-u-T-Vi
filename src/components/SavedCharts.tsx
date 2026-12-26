import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { formatDob, hourLabel } from '../data/hours';
import type { Palace } from '../data/mockData';
import type { Horoscope, useHoroscopes } from '../hooks/useHoroscopes';
import { BRANCHES, branchName, findPalace, mainStarText } from '../lib/chartView';
import { generateChart } from '../utils/chartGenerator';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { ErrorBox } from './ui/ErrorBox';
import { useToast } from './ui/Toast';

interface SavedChartsProps {
  store: ReturnType<typeof useHoroscopes>;
  limit?: number;
  filter?: string;
  onOpen: (item: Horoscope) => void;
  onDeleted?: (id: string) => void;
}

/** Bỏ dấu để gõ "anh" vẫn tìm ra "Ánh". */
const plain = (text: string) => text.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

const countReadings = (a: Horoscope['analyses']) =>
  (a?.holistic ? 1 : 0) + [a?.palaces, a?.self, a?.deep].reduce((n, group) => n + Object.keys(group ?? {}).length, 0);

/** Cung Mệnh của từng lá số, tính bằng đúng bộ an sao của lá số chi tiết. */
function menhOf(item: Horoscope): Palace | undefined {
  // Thiếu ngày hoặc giờ thì generateChart tự lấy giá trị mặc định, kết quả không có nghĩa.
  if (!item.dob || !item.hour) return undefined;
  try {
    const chart = generateChart({ name: item.name, dob: item.dob, hour: item.hour, gender: item.gender, viewYear: item.viewYear });
    return chart.centralInfo.isMock ? undefined : findPalace(chart.palaces, 'Mệnh');
  } catch { return undefined; }
}

const MiniBoard: React.FC<{ litId?: string }> = ({ litId }) => (
  <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
    {BRANCHES.map(({ id, row, col }) => (
      <rect key={id} x={(col - 1) * 10 + 0.5} y={(row - 1) * 10 + 0.5} width="9" height="9" fill={id === litId ? 'var(--color-tim)' : 'var(--color-mat)'} stroke="var(--color-vien)" strokeWidth="0.75" />
    ))}
    <rect x="10.5" y="10.5" width="19" height="19" fill="var(--color-dem)" />
  </svg>
);

export const SavedCharts: React.FC<SavedChartsProps> = ({ store, limit, filter = '', onOpen, onDeleted }) => {
  const [deleting, setDeleting] = useState<Horoscope | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const { items, status, reload, remove } = store;
  const menh = useMemo(() => new Map(items.map((item) => [item.id, menhOf(item)])), [items]);

  if (status === 'loading' || status === 'idle') {
    return (
      <div aria-busy="true">
        <p className="sr-only" role="status">Đang tải lá số đã lưu…</p>
        {[0, 1, 2].map((n) => <div key={n} className="dong-cho h-[4.75rem] border-t border-ke py-4"><div className="h-5 w-44 bg-ke/60" /><div className="mt-2 h-4 w-64 max-w-full bg-ke/40" /></div>)}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <ErrorBox title="Không tải được danh sách lá số" action="Tải lại" onRetry={() => void reload()}>Kiểm tra mạng rồi thử lại. Lá số đã lưu của bạn không bị mất.</ErrorBox>
    );
  }

  const needle = plain(filter.trim());
  const matched = needle ? items.filter((i) => plain(i.name ?? '').includes(needle)) : items;
  const visible = limit ? matched.slice(0, limit) : matched;

  if (!items.length) return <p className="border-t border-ke py-6 text-muc-phu">Bạn chưa lưu lá số nào. Lá số lập khi đang đăng nhập sẽ tự lưu vào đây.</p>;
  if (!matched.length) return <p className="border-t border-ke py-6 text-muc-phu">Không có lá số nào tên “{filter.trim()}”.</p>;

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id);
      onDeleted?.(deleting.id);
      toast('Đã xóa lá số.');
    } catch (error) {
      console.error('Error deleting horoscope', error);
      toast('Chưa xóa được lá số. Hãy thử lại.', 'error');
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  return (
    <>
      <ul>
        {visible.map((item) => {
          const palace = menh.get(item.id);
          const readings = countReadings(item.analyses);
          const name = item.name || 'Lá số chưa đặt tên';
          return (
            <li key={item.id} className="flex items-stretch border-t border-ke last:border-b">
              <button type="button" onClick={() => onOpen(item)} className="group flex min-w-0 flex-1 items-center gap-4 py-3.5 pr-2 text-left">
                <MiniBoard litId={palace?.id} />
                <span className="grid min-w-0 flex-1 gap-x-8 gap-y-0.5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)_7.5rem] lg:items-baseline">
                  <span className="line-clamp-2 font-serif text-xl font-bold leading-snug group-hover:text-tim">{name}</span>
                  <span className="text-sm text-muc-phu">{formatDob(item.dob)}, {hourLabel(item.hour)}, {item.gender === 'Nữ giới' ? 'nữ' : 'nam'}</span>
                  {palace && <span className="text-sm">Mệnh tại {branchName(palace.id)}, {mainStarText(palace)}</span>}
                  {readings > 0 && <span className="text-sm text-muc-phu">{readings} bài luận giải</span>}
                </span>
              </button>
              <button type="button" onClick={() => setDeleting(item)} aria-label={`Xóa lá số ${name}`} className="grid w-12 shrink-0 place-items-center text-muc-phu hover:text-loi">
                <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {deleting && (
        <Dialog title="Xóa lá số này?" onClose={() => setDeleting(null)}>
          <p className="mt-3">Lá số của <strong className="font-semibold">{deleting.name || 'người chưa đặt tên'}</strong> và các bài luận giải đi kèm sẽ bị xóa, không khôi phục được.</p>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleting(null)}>Giữ lại</Button>
            <Button variant="danger" disabled={busy} onClick={confirmDelete}>{busy ? 'Đang xóa…' : 'Xóa lá số'}</Button>
          </div>
        </Dialog>
      )}
    </>
  );
};
