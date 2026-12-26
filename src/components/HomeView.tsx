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
    <div className="khung pb-16 pt-4 md:pt-6">
      <div className="grid gap-7 lg:grid-cols-[minmax(17rem,24rem)_1fr] lg:gap-12">
        <div>
          <h1 className="chu-lon text-[2.5rem] md:text-[4rem] md:leading-[1.05]">Lập lá số từ giờ bạn sinh ra</h1>
          <p className="mt-5 max-w-md text-[1.0625rem]">
            Điền ngày sinh, rồi chọn một trong 12 khung giờ. AstroTuVi an sao vào 12 cung, chỉ ra đại vận bạn đang đi và giải thích bằng lời dễ hiểu.
          </p>
          <p className="mt-4 hidden max-w-md text-[1.0625rem] md:block">Giờ sinh quyết định vị trí cung Mệnh. Nếu chưa chắc, hãy hỏi người thân hoặc xem giấy khai sinh trước.</p>
          <p className="mt-4 lg:mt-7">
            Muốn xem thử trước?{' '}
            <button type="button" onClick={onSample} className="min-h-11 font-semibold underline decoration-2 underline-offset-[5px] hover:text-son-dam">Xem lá số mẫu</button>
          </p>
        </div>
        <BirthBoard onSubmit={onGenerate} />
      </div>

      {showSaved && (
        <section className="mt-16" aria-labelledby="saved-title">
          <div className="mb-3 flex items-end justify-between gap-4">
            <h2 id="saved-title" className="chu-lon text-[2rem]">Lá số đã lưu</h2>
            <Button variant="text" onClick={onProfiles}>{store.items.length > 5 ? `Xem cả ${store.items.length} lá số` : 'Mở trang hồ sơ'}</Button>
          </div>
          <SavedCharts store={store} limit={5} onOpen={onOpen} onDeleted={onDeleted} />
        </section>
      )}

      <section className="mt-16 grid gap-6 md:mt-24 lg:grid-cols-[minmax(17rem,24rem)_1fr] lg:gap-12" aria-labelledby="palaces-title">
        <div>
          <h2 id="palaces-title" className="chu-lon text-[2rem] md:text-[2.75rem]">12 cung nói về điều gì</h2>
          <p className="mt-4 max-w-md text-[1.0625rem]">Mỗi cung là một mặt của đời sống. Khi đọc một cung, người xem Tử Vi luôn nhìn cả cung đối diện và hai cung tam hợp với nó. Lá số của bạn sẽ vẽ sẵn các đường nối đó.</p>
        </div>
        <dl className="ghep grid-cols-2 max-sm:-mx-4 xl:grid-cols-3">
          {Object.entries(PALACE_MEANING).map(([name, meaning]) => (
            <div key={name} className="bg-men px-3.5 py-3 sm:px-4 sm:py-4">
              <dt className="text-xl font-bold leading-snug">{name}</dt>
              <dd className="mt-1 max-sm:text-[0.9375rem] max-sm:leading-snug">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
};
