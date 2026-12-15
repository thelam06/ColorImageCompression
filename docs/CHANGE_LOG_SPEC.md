# Quy trình phát triển & rào chắn kiểm soát code

Tài liệu này quy định cách làm việc tuần tự theo từng file và các rào chắn bắt buộc để bảo vệ những file thuật toán lõi hiện có, đồng thời triển khai giao diện bằng React.js + Bootstrap.

## 1. Quy ước file nhật ký (`CHANGE_LOG.md`)

### Quy tắc cập nhật `CHANGE_LOG.md`

Sau mỗi lần sửa hoặc viết code, dù chỉ thay đổi một hàm nhỏ, phải thêm một mục mới vào `CHANGE_LOG.md`.

Mỗi mục cần ghi rõ:

- **File tác động:** đường dẫn file cụ thể.
- **Phần đã sửa/thêm:** tên hàm, class, component hoặc khối logic.
- **Đã làm gì & lý do:** mô tả ngắn gọn thay đổi và mục đích.
- **Trạng thái kiểm tra:** đã chạy test, benchmark hoặc build chưa; kết quả ra sao.

### Mẫu một mục nhật ký

```markdown
## [YYYY-MM-DD HH:MM] - <tên_file> (<loại: feat | refactor | fix | ui>)
- **Phần sửa/thêm:** <tên hàm / class / block / component>
- **Đã làm gì:** <mô tả cụ thể thay đổi>
- **Lý do:** <lý do kỹ thuật hoặc yêu cầu bài toán>
- **Kiểm tra:** <cách đã kiểm tra và kết quả>
```

## 2. Rào chắn bắt buộc trước & sau mỗi lần code

Mọi lượt chỉnh sửa hoặc viết code, kể cả khi làm cùng AI hoặc giao task cho công cụ hỗ trợ code, đều phải tuân thủ bốn rào chắn sau:

1. **Mỗi lượt chỉ làm một file:** Không sửa lan man nhiều file cùng lúc, trừ khi đã tách thành các bước nhỏ rõ ràng và được duyệt từng bước.
2. **Thảo luận phương án trước, chốt mới viết code:** Trình bày phương án hoặc các lựa chọn ngắn gọn; chỉ viết code khi đã thống nhất hướng đi.
3. **Bảo vệ lõi thuật toán:** Các file thuật toán lõi (`backend/src/sampling.py`, `backend/src/wu_init_methods.py`, `backend/src/init_methods.py`, `backend/src/kmeans_rgb.py`, `backend/src/metrics.py`, `backend/src/compressor.py`, `backend/experiments/run_benchmark.py`) là trọng tâm đồ án. Khi làm giao diện, không sửa ngầm logic thuật toán nếu chưa có lý do và chưa chốt.
4. **Ghi nhật ký bắt buộc:** Kết thúc mỗi lần sửa hoặc viết code phải cập nhật `CHANGE_LOG.md`. Nếu chưa ghi nhật ký, coi như bước làm việc chưa hoàn tất.

## 3. Quy trình nhỏ gọn theo từng file

Làm theo đúng thứ tự dưới đây. Hoàn thành trọn vẹn một file (code + kiểm tra + ghi `CHANGE_LOG.md`) rồi mới chuyển sang file tiếp theo.
*Lưu ý: Không sửa ngầm các file đã tồn tại khi chưa được người dùng chốt*

### Nhóm A: Các file thuật toán lõi

Rà soát và nối luồng theo từng file.

- **File 1 — `backend/src/wu_init_methods.py`**
  - *Mục tiêu nhỏ:* Khởi tạo `K` tâm cụm RGB tất định bằng cách chia hộp theo độ phân tán/biên độ (`_ColorBox`, `_split_box`, `wu_init`) và bù đủ `K` tâm nếu thiếu màu phân biệt.
  - *Kiểm tra & ghi log:* Kiểm tra đầu ra dạng `(K, 3)` với các giá trị `K` khác nhau; ghi kết quả vào `CHANGE_LOG.md`.

- **File 2 — `backend/src/kmeans_rgb.py`**
  - *Mục tiêu nhỏ:* Bọc `sklearn.cluster.KMeans` trong `fit_kmeans_sklearn(X, K, init, n_init, max_iter, random_state)` và trả về `model.cluster_centers_`.
  - *Kiểm tra & ghi log:* Kiểm tra truyền cả `init` dạng mảng `(K, 3)` lẫn chuỗi (`"k-means++"` / `"random"`); ghi kết quả vào `CHANGE_LOG.md`.

- **File 3 — `backend/src/init_methods.py`**
  - *Mục tiêu nhỏ:* Tách riêng `get_init_params(X, K, init_mode, seed)` để trả về `(init_value, n_init)` cho từng chế độ (`wu_init`, `k-means++`, `random`).
  - *Kiểm tra & ghi log:* Kiểm tra đủ ba chế độ và trường hợp `init_mode` không hợp lệ; ghi kết quả vào `CHANGE_LOG.md`.

- **File 4 — `backend/src/compressor.py`**
  - *Mục tiêu nhỏ:* Nối `downsample_nni` → `get_init_params` → `fit_kmeans_sklearn` → `map_to_palette` → lưu ảnh → `evaluate_image` trong `compress_image`.
  - *Kiểm tra & ghi log:* Kiểm tra kết quả trả về có đủ `mse`, `psnr_db`, `orig_kb`, `comp_kb`, `time_ms`; ghi kết quả vào `CHANGE_LOG.md`.

- **File 5 — `backend/src/sampling.py`**
  - *Mục tiêu nhỏ:* Rà soát cách lấy mẫu NNI và điều kiện biên của `df` trong khoảng `(0, 1]`.
  - *Kiểm tra & ghi log:* Kiểm tra các giá trị `df` hợp lệ và không hợp lệ; ghi kết quả vào `CHANGE_LOG.md`.

- **File 6 — `backend/src/metrics.py`**
  - *Mục tiêu nhỏ:* Rà soát công thức tính MSE, PSNR, dung lượng ảnh và thời gian xử lý.
  - *Kiểm tra & ghi log:* Kiểm tra các chỉ số trên ảnh đầu vào và kết quả nén; ghi kết quả vào `CHANGE_LOG.md`.

- **File 7 — `backend/experiments/run_benchmark.py`**
  - *Mục tiêu nhỏ:* Chạy ma trận thực nghiệm `df × init_mode × K`.
  - *Kiểm tra & ghi log:* Xác nhận toàn bộ ma trận benchmark chạy thông suốt; ghi kết quả vào `CHANGE_LOG.md`.

### Nhóm B: Giao diện Frontend

Sử dụng React.js + Bootstrap; không yêu cầu tài khoản.

- **File 8 — `frontend/src/api/compressApi.js`**
  - *Mục tiêu nhỏ:* Viết hàm gọi dịch vụ nén ảnh, dùng biến môi trường cấu hình base URL (ví dụ `VITE_API_BASE_URL`), xử lý lỗi mạng/HTTP và chuẩn hóa dữ liệu trả về.
  - *Kiểm tra & ghi log:* Kiểm tra phản hồi thành công và trường hợp lỗi; ghi kết quả vào `CHANGE_LOG.md`.

- **File 9 — `frontend/src/components/Navbar.jsx`**
  - *Mục tiêu nhỏ:* Tạo thanh điều hướng Bootstrap hiển thị tên đề tài và chuyển nhanh giữa Landing Page và trang Test nén ảnh, không cần đăng nhập.
  - *Kiểm tra & ghi log:* Kiểm tra hiển thị và điều hướng; ghi kết quả vào `CHANGE_LOG.md`.

- **File 10 — `frontend/src/pages/LandingPage.jsx`**
  - *Mục tiêu nhỏ:* Giới thiệu bài toán nén ảnh màu bằng K-means RGB, giảm mẫu NNI (`df`), khởi tạo Wu (`wu_init`), các chỉ số đánh giá và nút CTA chuyển sang trang test ảnh.
  - *Kiểm tra & ghi log:* Kiểm tra bố cục và nút CTA; ghi kết quả vào `CHANGE_LOG.md`.

- **File 11 — `frontend/src/components/ConfigSidebar.jsx`**
  - *Mục tiêu nhỏ:* Tạo sidebar trái để chọn `K`, bật/tắt NNI và chọn `df`, bật/tắt Wu Init (`wu_init` khi bật, `k-means++` khi tắt; không đưa `random` lên giao diện), chạy nén (có trạng thái loading) và reset.
  - *Kiểm tra & ghi log:* Kiểm tra trạng thái bật/tắt các điều khiển và khóa nút khi đang chạy; ghi kết quả vào `CHANGE_LOG.md`.

- **File 12 — `frontend/src/components/ImageComparisonStage.jsx`**
  - *Mục tiêu nhỏ:* Tạo khu vực giữa gồm hai ô ảnh: ô trái hỗ trợ kéo thả/chọn ảnh gốc và hiển thị thông tin cơ bản; ô phải hiển thị ảnh sau nén cùng trạng thái chờ/tải ảnh.
  - *Kiểm tra & ghi log:* Kiểm tra kéo thả file, xem trước ảnh gốc và hiển thị ảnh nén; ghi kết quả vào `CHANGE_LOG.md`.

- **File 13 — `frontend/src/components/MetricsSidebar.jsx`**
  - *Mục tiêu nhỏ:* Tạo sidebar phải hiển thị MSE, PSNR (dB), `orig_kb`, `comp_kb`, `time_ms` và cấu hình `K`, `df`, `init_mode` đã áp dụng.
  - *Kiểm tra & ghi log:* Kiểm tra trạng thái rỗng ban đầu và khi có kết quả; ghi kết quả vào `CHANGE_LOG.md`.

- **File 14 — `frontend/src/pages/CompressPlayground.jsx`**
  - *Mục tiêu nhỏ:* Ghép `ConfigSidebar`, `ImageComparisonStage` và `MetricsSidebar` theo bố cục hai sidebar — hai ô ảnh; quản lý trạng thái loading/lỗi và luồng nén ảnh.
  - *Kiểm tra & ghi log:* Kiểm tra luồng chọn ảnh → bấm nén → xem ảnh nén và chỉ số; ghi kết quả vào `CHANGE_LOG.md`.

- **File 15 — `frontend/src/App.jsx`**
  - *Mục tiêu nhỏ:* Nối các trang và thành phần của ứng dụng theo cấu trúc frontend đã chọn.
  - *Kiểm tra & ghi log:* Kiểm tra ứng dụng khởi chạy và điều hướng đến các trang; ghi kết quả vào `CHANGE_LOG.md`.

## 4. Checklist nhanh trước khi chuyển sang file kế tiếp

- [ ] Chỉ sửa đúng file đang làm, trừ khi đã thống nhất mở rộng sang file khác.
- [ ] Code chạy được, không còn lỗi cú pháp hay sai lệch tham số.
- [ ] Đã ghi rõ file sửa, phần sửa, việc đã làm, lý do và kết quả kiểm tra vào `CHANGE_LOG.md`.
