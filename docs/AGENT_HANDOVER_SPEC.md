# Hướng dẫn dành cho Agent: Soạn tài liệu bàn giao để tiếp nhận dự án nhanh

Tài liệu này quy định **cách agent viết bản bàn giao** sau khi hoàn thành code hoặc bàn giao một dự án có sẵn cho người dùng. Mục tiêu là giúp lập trình viên tiếp nhận **nắm được cốt lõi dự án nhanh nhất** và **biết cách khai thác agent** để đọc, kiểm tra và làm chủ mã nguồn thay vì phải mò mẫm từ đầu.

---

*Lưu ý: Ghi lại kết quả bàn giao vào file HANDOVER.md*

## 1. Góc nhìn & vai trò khi viết tài liệu bàn giao

* **Người đọc là lập trình viên tiếp nhận:** Họ cần biết *cốt lõi hệ thống làm gì, kiến trúc chia ra sao, dữ liệu chạy qua những đâu, điểm nào dễ lỗi, và cần làm gì đầu tiên để chạy được*.
* **Agent là trợ lý tăng tốc tiếp nhận (onboarding co-pilot):** Tài liệu bàn giao không chỉ liệt kê thông tin tĩnh mà phải chỉ ra **cách dùng agent để tra cứu luồng, giải thích đoạn khó, viết test kiểm chứng và rà soát rủi ro** theo từng bước.
* **Ưu tiên cốt lõi trước, chi tiết lặt vặt sau:** Làm rõ bài toán trung tâm và luồng dữ liệu chính trước khi đi sâu vào từng hàm phụ hay cấu hình chi tiết.

---

## 2. Cấu trúc bắt buộc của bản "Tài liệu bàn giao" mà Agent cần tạo

Khi được yêu cầu viết tài liệu bàn giao, agent phải trình bày đầy đủ **7 phần** sau:

### Phần 1: Tóm tắt cốt lõi dự án (Core Overview)
* Dự án giải quyết bài toán gì? Giá trị/chức năng chính nằm ở đâu?
* Đâu là **trọng tâm cốt lõi** (thuật toán, luồng xử lý chính, mô hình dữ liệu) và đâu là **phần mở rộng/phụ trợ** (giao diện, API, script tiện ích).
* Danh sách nhanh các công nghệ/thư viện chính đang dùng.

### Phần 2: Bản đồ kiến trúc & cây thư mục có chú giải vai trò
* Cây thư mục gọn gàng, gắn giải thích ngắn cho từng thư mục/file quan trọng (ai giữ trách nhiệm gì, file nào là điểm vào chính).

### Phần 3: Luồng chạy xuyên suốt & vòng đời dữ liệu (End-to-End Flow)
* Mô tả từng chặng từ lúc nhận đầu vào $\rightarrow$ xử lý trung gian $\rightarrow$ trả đầu ra.
* Chỉ rõ **dạng/cấu trúc dữ liệu biến đổi ra sao** qua từng bước và **hàm/module nào** thực hiện bước đó.

### Phần 4: Các quyết định thiết kế & "vùng nhạy cảm" cần biết
* Giải thích *vì sao thiết kế như vậy* (các quy ước tham số, cách tách module, cách xử lý trường hợp biên/lỗi).
* Cảnh báo **những phần không nên sửa bừa** nếu chưa hiểu rõ tác động, cùng các rào chắn/quy ước làm việc của dự án (nếu có).

### Phần 5: Hướng dẫn khởi chạy & kiểm chứng nhanh (Quickstart & Smoke Check)
* Các bước tối thiểu để dựng môi trường, chạy thử và xác nhận hệ thống hoạt động đúng kỳ vọng.
* Bảng các **lỗi thường gặp khi mới chạy** và cách xử lý nhanh.

### Phần 6: Cẩm nang dùng Agent để tiếp nhận dự án nhanh hơn
* Cung cấp bộ **mẫu câu lệnh (prompt)** thực chiến để lập trình viên dùng ngay với agent khi đọc dự án, ví dụ:
  * *"Trace luồng dữ liệu từ `<input>` đến `<output>` qua các file và chỉ rõ biến đổi ở từng hàm."*
  * *"Giải thích vai trò và điều kiện biên của file `<ten_file>`, liệt kê các hàm quan trọng."*
  * *"Tìm các điểm dễ lỗi, giả định ngầm hoặc chỗ thiếu kiểm tra đầu vào trong `<module>`."*
  * *"Giúp tôi viết bộ test nhỏ để kiểm chứng `<chuc_nang_cot_loi>` trước khi tôi sửa code."*
* Hướng dẫn cách **hỏi từng lớp** (tổng quan $\rightarrow$ luồng chính $\rightarrow$ file cụ thể $\rightarrow$ dòng/nhánh phức tạp) để không bị quá tải thông tin.

### Phần 7: Lộ trình tự kiểm tra & câu hỏi xác nhận hiểu bài
* Danh sách việc nên làm trong 30–60 phút đầu tiếp nhận dự án.
* 4–6 câu hỏi tự kiểm tra để lập trình viên xác nhận mình đã thực sự hiểu cốt lõi và có thể tự giải thích lại dự án.

---

## 3. Quy tắc viết của Agent để tài liệu thực sự dễ tiếp nhận

1. **Rõ ràng, có cấu trúc, dễ quét ý:** Dùng heading, danh sách, bảng và sơ đồ luồng chữ ngắn gọn; tránh các đoạn văn dài dàn trải.
2. **Không nói chung chung mơ hồ:** Tránh các câu như *"file này xử lý logic chính"* mà không nêu tên hàm, input/output hoặc luồng gọi.
3. **Phân biệt rõ cái đã làm vs cái còn giả định/chưa kiểm thử:** Nêu trung thực mức độ hoàn thiện và những điểm cần kiểm chứng thêm khi chạy thực tế.
4. **Giữ giọng văn hỗ trợ, thực tế:** Viết như một đồng đội kỹ thuật bàn giao rõ ràng, giúp người nhận tự tin bắt tay vào việc ngay.