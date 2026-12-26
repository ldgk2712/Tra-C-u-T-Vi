import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { PALACE_MEANING } from '../data/glossary';
import type { Horoscope, useHoroscopes } from '../hooks/useHoroscopes';
import { BirthBoard, type BirthForm } from './BirthBoard';
import { SavedCharts } from './SavedCharts';
import { Button } from './ui/Button';

interface HomeViewProps {
  store: ReturnType<typeof useHoroscopes>;
  onGenerate: (data: BirthForm) => void | Promise<void>;
  onOpen: (item: Horoscope) => void;
  onSample: () => void;
  onProfiles: () => void;
  onDeleted: (id: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ store, onGenerate, onOpen, onSample, onProfiles, onDeleted }) => {
  const { user } = useAuth();
  const showSaved = !!user && (store.status !== 'ready' || store.items.length > 0);

  return (
    <div className="khung pb-20 pt-6 md:pt-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(17rem,22rem)_1fr] lg:gap-12">
        <div className="lg:pt-6">
          <h1 className="text-[2.5rem] font-bold leading-[1.08] md:text-[3.25rem]">Lập lá số từ giờ bạn sinh ra</h1>
          <p className="mt-4 max-w-md text-muc-phu">
            Điền ngày sinh vào Thiên Bàn, chọn một trong 12 khung giờ quanh bàn. AstroTuVi an sao vào 12 cung, chỉ ra đại vận bạn đang đi và giải thích bằng lời dễ hiểu.
          </p>
          <p className="mt-4 hidden max-w-md text-muc-phu md:block">Giờ sinh quyết định vị trí cung Mệnh. Nếu chưa chắc, hãy hỏi người thân hoặc xem giấy khai sinh trước.</p>
          <p className="mt-5 text-sm lg:mt-8">
            Muốn xem thử trước?{' '}
            <button type="button" onClick={onSample} className="min-h-11 font-semibold text-tim underline underline-offset-4 hover:text-tim-dam">Xem lá số mẫu</button>
          </p>
        </div>
        <BirthBoard onSubmit={onGenerate} />
      </div>

      {showSaved && (
        <section className="mt-16" aria-labelledby="saved-title">
          <div className="mb-3 flex items-end justify-between gap-4">
            <h2 id="saved-title" className="text-[1.75rem] font-bold leading-tight">Lá số đã lưu</h2>
            <Button variant="text" onClick={onProfiles}>{store.items.length > 5 ? `Xem cả ${store.items.length} lá số` : 'Mở trang hồ sơ'}</Button>
          </div>
          <SavedCharts store={store} limit={5} onOpen={onOpen} onDeleted={onDeleted} />
        </section>
      )}

      <section className="mt-16 grid gap-6 lg:grid-cols-[minmax(17rem,22rem)_1fr] lg:gap-12" aria-labelledby="palaces-title">
        <div>
          <h2 id="palaces-title" className="text-4xl font-bold leading-tight">12 cung nói về điều gì</h2>
          <p className="mt-3 max-w-md text-muc-phu">Mỗi cung là một mặt của đời sống. Khi đọc một cung, người xem Tử Vi luôn nhìn cả cung đối diện và hai cung tam hợp với nó. Lá số của bạn sẽ vẽ sẵn các đường nối đó.</p>
        </div>
        <dl className="grid gap-x-10 sm:grid-cols-2">
          {Object.entries(PALACE_MEANING).map(([name, meaning]) => (
            <div key={name} className="grid grid-cols-[6.5rem_1fr] gap-3 border-t border-ke py-3.5">
              <dt className="font-serif text-xl font-bold leading-snug">{name}</dt>
              <dd className="text-sm">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
};
