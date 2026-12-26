import type { ReactNode } from 'react';
import { Link, useAnchor } from '../lib/router';
import { useTitle } from '../lib/useTitle';

const Part = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} className="scroll-mt-6 border-t border-ink pt-5 md:grid md:grid-cols-[16rem_1fr] md:gap-10">
    <h2 className="text-2xl">{title}</h2>
    <div className="mt-3 max-w-prose space-y-3 leading-relaxed text-ink-2 md:mt-0">{children}</div>
  </section>
);

export default function MethodPage() {
  useTitle('Phương pháp');
  useAnchor();
  return (
    <div className="shell pt-10">
      <h1 className="max-w-2xl text-[clamp(2rem,6vw,3rem)] leading-tight">Phương pháp và giới hạn</h1>
      <p className="mt-4 max-w-prose leading-relaxed text-ink-2">Trang này nói rõ lá số được tính thế nào, AI làm gì, và những điểm mà các trường phái Tử Vi chưa thống nhất.</p>
      <div className="mt-10 space-y-10">
        <Part id="tinh-toan" title="Phần tính toán">
          <p>Ngày sinh dương lịch được đổi sang âm lịch Việt Nam. Từ ngày, tháng, năm, giờ âm lịch và giới tính, hệ thống an 14 chính tinh, các phụ tinh, Tứ Hóa, Tuần, Triệt và vòng Tràng Sinh vào 12 cung.</p>
          <p>Đại Vận khởi từ cung Mệnh, tuổi khởi bằng số Cục. Dương Nam và Âm Nữ đi thuận, Âm Nam và Dương Nữ đi nghịch. Can của 12 cung theo phép ngũ hổ độn, khởi từ cung Dần.</p>
          <p>Mọi con số về tuổi là tuổi âm. Năm xem chỉ làm thay đổi sao lưu, Tiểu Hạn và tuổi, không làm thay đổi lá số gốc.</p>
        </Part>
        <Part id="luan-giai" title="Phần luận giải của AI">
          <p>Khi bạn yêu cầu một bài luận hoặc đặt câu hỏi, máy chủ dựng lại lá số rồi chuyển dữ kiện các cung cho AI viết. Bài luận có thể nằm trong hàng đợi vài phút đến vài giờ. Nhiều AI cùng tham gia, nên văn phong giữa các bài có thể khác nhau. AI không tham gia vào việc an sao.</p>
          <p>AI được yêu cầu dẫn sao và cung cho mỗi nhận định. Trang web đối chiếu từng căn cứ với lá số và gạch bỏ căn cứ không khớp. Việc này kiểm tra được vị trí sao, không chứng minh được lời diễn giải là đúng.</p>
          <p>Tử Vi là hệ thống tín ngưỡng, chưa có cơ sở khoa học. Đừng dựa vào nội dung này để quyết định về sức khỏe, pháp lý hay tài chính.</p>
        </Part>
        <Part id="can-xac-minh" title="Những điểm chưa thống nhất">
          <ul className="list-disc space-y-3 pl-5">
            <li><strong className="font-medium text-ink">Sinh từ 23:00 đến 23:59.</strong> Có nơi tính sang ngày hôm sau. Trang này tính theo đúng ngày bạn nhập.</li>
            <li><strong className="font-medium text-ink">Sinh tháng nhuận.</strong> Lá số dùng số của tháng nhuận như tháng chính. Có trường phái tính nửa sau tháng nhuận sang tháng kế tiếp.</li>
            <li><strong className="font-medium text-ink">Khôi, Việt của can Canh.</strong> Sao bản mệnh an tại Ngọ và Dần, còn sao lưu an tại Sửu và Mùi. Hai cách đều có người dùng.</li>
            <li><strong className="font-medium text-ink">Chủ Mệnh và chủ Thân.</strong> Đang lấy theo chi năm sinh. Có sách lấy chủ Mệnh theo cung Mệnh.</li>
            <li><strong className="font-medium text-ink">Độ sáng của sao.</strong> Bảng miếu, vượng, đắc, hãm khác nhau giữa các sách, nhất là với phụ tinh.</li>
          </ul>
        </Part>
        <Part id="du-lieu" title="Dữ liệu của bạn">
          <p>Khi chưa đăng nhập, tên, ngày giờ sinh, giới tính và bài luận được lưu trong trình duyệt này. Bạn xóa được trong mục <Link className="link" href="/ho-so">Hồ sơ</Link>.</p>
          <p>Khi đăng nhập bằng Google, hồ sơ được lưu trong cơ sở dữ liệu Firebase và quy tắc truy cập chỉ cho phép chính tài khoản của bạn đọc hay sửa.</p>
          <p>Khi dùng luận giải hoặc hỏi đáp, máy chủ nhận ngày giờ sinh để dựng lá số. Dịch vụ AI (Claude, ChatGPT, Google Gemini, Groq, OpenRouter hoặc máy chủ riêng của trang) chỉ nhận năm sinh dạng Can Chi, giới tính, tuổi, vị trí các sao và câu hỏi của bạn. Tên hồ sơ và ngày sinh không được gửi.</p>
          <p>Trong ô hỏi đáp, máy chủ tự che email, số điện thoại, ngày tháng và số giấy tờ, nhưng không nhận ra được mọi tên riêng hay chuyện riêng. Gói miễn phí của Gemini và một số máy chủ của OpenRouter có thể dùng nội dung nhận được để cải thiện sản phẩm, nên đừng nhập thông tin nhạy cảm.</p>
          <p>Khi bài luận nằm trong hàng đợi, máy chủ giữ ngày giờ sinh cùng yêu cầu và xóa ngay khi bài xong. Người quản lý trang đọc được bài luận khi cần duyệt, nhưng không thấy tên hay ngày sinh.</p>
          <p>Bài luận được lưu thêm trong kho chung để lá số giống nhau không phải viết lại. Bản lưu này không kèm tên, tài khoản hay ngày sinh.</p>
        </Part>
      </div>
    </div>
  );
}
