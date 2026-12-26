import { ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { palaceByName } from '../core/analysis';
import { generateChart } from '../core/chart';
import { formatDate } from '../core/lunar';
import { hourOf } from '../core/constants';
import { Link } from '../lib/router';
import { toBirth, type Profile } from '../services/profiles';

interface Props { profile: Profile; onEdit?: () => void; onDelete?: () => void }

export function ProfileRow({ profile, onEdit, onDelete }: Props) {
  const chart = useMemo(() => {
    try { return generateChart(toBirth(profile, new Date().getFullYear())); } catch { return null; }
  }, [profile]);
  const menh = chart && palaceByName(chart, 'Mệnh');

  return (
    <li className="flex items-center gap-1">
      <Link href={`/la-so/${profile.id}`} className="group flex min-w-0 flex-1 items-center gap-4 py-4">
        <div className="min-w-0 flex-1 md:grid md:grid-cols-[1.2fr_1fr_1.3fr] md:items-baseline md:gap-6">
          <p className="truncate font-serif text-lg font-semibold group-hover:text-seal">{profile.name || 'Chưa đặt tên'}</p>
          <p className="text-sm text-ink-2 tabular-nums">
            {chart ? formatDate(chart.info.solar) : profile.dob || 'Thiếu ngày sinh'} · giờ {hourOf(profile.hour)?.branch ?? '?'} · {profile.gender === 'Nam giới' ? 'Nam' : 'Nữ'}
          </p>
          <p className="truncate text-sm text-ink-3">
            {chart && menh ? `${chart.info.menh} · Mệnh ${menh.mainStars.map((s) => s.name).join(', ') || 'Vô Chính Diệu'}` : 'Cần bổ sung thông tin sinh'}
          </p>
        </div>
        {!onEdit && <ChevronRight size={18} className="shrink-0 text-ink-3" aria-hidden />}
      </Link>
      {onEdit && <button type="button" className="btn-icon shrink-0" onClick={onEdit} aria-label={`Sửa hồ sơ ${profile.name}`} title="Sửa"><Pencil size={17} /></button>}
      {onDelete && <button type="button" className="btn-icon shrink-0 hover:!text-seal" onClick={onDelete} aria-label={`Xóa hồ sơ ${profile.name}`} title="Xóa"><Trash2 size={17} /></button>}
    </li>
  );
}
