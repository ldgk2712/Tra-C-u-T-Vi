import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { Horoscope, useHoroscopes } from '../hooks/useHoroscopes';
import { SavedCharts } from './SavedCharts';
import { Button } from './ui/Button';

interface ProfilesViewProps {
  store: ReturnType<typeof useHoroscopes>;
  signingIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpen: (item: Horoscope) => void;
  onCreate: () => void;
  onDeleted: (id: string) => void;
}

export const ProfilesView: React.FC<ProfilesViewProps> = ({ store, signingIn, onSignIn, onSignOut, onOpen, onCreate, onDeleted }) => {
  const { user, loading } = useAuth();
  const [filter, setFilter] = useState('');

  if (loading) return <div className="khung py-16"><p role="status">Đang kiểm tra tài khoản…</p></div>;

  if (!user) {
    return (
      <div className="khung grid gap-10 py-10 md:py-16 lg:grid-cols-2 lg:items-center">
        <div className="max-w-xl">
          <h1 className="text-[2.5rem] font-bold leading-[1.08] md:text-[3.25rem]">Đăng nhập để giữ lá số của bạn</h1>
          <p className="mt-4 text-muc-phu">Bạn vẫn lập và đọc lá số được khi chưa đăng nhập, nhưng lá số sẽ mất khi đóng trình duyệt.</p>
          <Button className="mt-7 min-h-12 w-full text-base sm:w-auto" onClick={onSignIn} disabled={signingIn}>
            {signingIn ? 'Đang mở cửa sổ Google…' : 'Đăng nhập với Google'}
          </Button>
        </div>
        <ul className="on-dem divide-y divide-dem-vien/40 px-6 md:px-10">
          {[
            ['Lá số tự lưu', 'Mỗi lá số bạn lập khi đang đăng nhập sẽ vào thẳng danh sách.'],
            ['Giữ cả bài luận giải', 'Bài đã viết mở lại được ngay, không phải chờ AI viết lần nữa.'],
            ['Chỉ mình bạn xem', 'Lá số gắn với tài khoản Google của bạn, người khác không mở được.'],
          ].map(([title, text]) => (
            <li key={title} className="py-6"><p className="font-serif text-[1.375rem] font-bold">{title}</p><p className="mt-1 text-sm text-dem-phu">{text}</p></li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="khung pb-20 pt-8 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold leading-tight">Hồ sơ lá số</h1>
          <p className="mt-1 text-sm text-muc-phu [overflow-wrap:anywhere]">{user.displayName ? `${user.displayName}, ${user.email}` : user.email}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onSignOut}>Đăng xuất</Button>
          <Button variant={store.status === 'error' ? 'secondary' : 'primary'} onClick={onCreate}>Lập lá số mới</Button>
        </div>
      </div>
      {store.items.length > 5 && (
        <div className="relative mt-7 max-w-md">
          <Search size={18} strokeWidth={1.75} className="absolute left-3 top-1/2 -translate-y-1/2 text-muc-phu" aria-hidden="true" />
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Tìm lá số theo tên" placeholder="Tìm theo tên…" className="h-11 w-full max-w-md rounded-[4px] border border-vien bg-mat pl-10 pr-3 text-base" />
        </div>
      )}
      <div className="mt-6"><SavedCharts store={store} filter={filter} onOpen={onOpen} onDeleted={onDeleted} /></div>
    </div>
  );
};
