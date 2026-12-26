import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { Horoscope, useHoroscopes } from '../hooks/useHoroscopes';
import { PalaceMap } from './PalaceMap';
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
          <h1 className="chu-lon text-[2.5rem] md:text-[3.5rem]">Đăng nhập để giữ lá số của bạn</h1>
          <p className="mt-5 text-[1.0625rem]">Bạn vẫn lập và đọc lá số được khi chưa đăng nhập, nhưng lá số sẽ mất khi đóng trình duyệt. Khi đã đăng nhập, lá số tự lưu cùng các bài luận giải và chỉ tài khoản Google của bạn mở được.</p>
          <Button className="mt-7 min-h-13 w-full text-lg sm:w-auto" onClick={onSignIn} disabled={signingIn}>
            {signingIn ? 'Đang mở cửa sổ Google…' : 'Đăng nhập với Google'}
          </Button>
        </div>
        <PalaceMap />
      </div>
    );
  }

  return (
    <div className="khung pb-16 pt-4 md:pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="chu-lon text-[2.5rem] md:text-[3.5rem]">Hồ sơ lá số</h1>
          <p className="mt-1 [overflow-wrap:anywhere]">{user.displayName ? `${user.displayName}, ${user.email}` : user.email}</p>
        </div>
        <div className="flex gap-6">
          <Button variant="text" onClick={onSignOut}>Đăng xuất</Button>
          <Button variant={store.status === 'error' ? 'text' : 'primary'} onClick={onCreate}>Lập lá số mới</Button>
        </div>
      </div>
      {store.items.length > 5 && (
        <div className="relative mt-7 max-w-md">
          <Search size={18} strokeWidth={1.75} className="absolute left-3 top-1/2 -translate-y-1/2 text-muc-phu" aria-hidden="true" />
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Tìm lá số theo tên" placeholder="Tìm theo tên…" className="h-12 w-full max-w-md rounded-[2px] bg-men placeholder:text-muc-phu pl-10 pr-3 text-base" />
        </div>
      )}
      <div className="mt-6"><SavedCharts store={store} filter={filter} onOpen={onOpen} onDeleted={onDeleted} /></div>
    </div>
  );
};
