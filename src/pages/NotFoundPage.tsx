import { Link } from '../lib/router';
import { useTitle } from '../lib/useTitle';

export default function NotFoundPage() {
  useTitle('Không tìm thấy trang');
  return (
    <div className="shell py-24">
      <h1 className="text-4xl">Không tìm thấy trang này</h1>
      <p className="mt-3 text-ink-2">Đường dẫn có thể đã đổi hoặc bị gõ nhầm.</p>
      <Link href="/" className="btn btn-ink mt-6">Về trang chủ</Link>
    </div>
  );
}
