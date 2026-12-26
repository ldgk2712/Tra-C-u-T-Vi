import { Link } from '../lib/router';

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line pb-24 md:pb-0">
      <div className="shell flex flex-col gap-4 py-8 text-sm text-ink-2 md:flex-row md:items-start md:justify-between">
        <p className="max-w-xl leading-relaxed">
          Tử Vi là một hệ thống tín ngưỡng và văn hóa. Nội dung ở đây để tham khảo và tự chiêm nghiệm, không thay cho tư vấn y tế, pháp lý hay tài chính.
        </p>
        <nav aria-label="Chân trang" className="flex gap-6">
          <Link className="link" href="/phuong-phap">Phương pháp và giới hạn</Link>
          <Link className="link" href="/phuong-phap#du-lieu">Dữ liệu của bạn</Link>
        </nav>
      </div>
    </footer>
  );
}
