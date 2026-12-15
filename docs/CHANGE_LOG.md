# Change Log

## [2026-12-14 21:36] - backend/src/wu_init_methods.py (review)
- **Phần sửa/thêm:** `wu_init`, `_ColorBox`, `_split_box`
- **Đã làm gì:** Rà soát khởi tạo hộp theo độ phân tán và cơ chế bù tâm; không sửa code lõi.
- **Lý do:** Giữ logic thuật toán hiện có và xác nhận đầu ra đúng hình dạng.
- **Kiểm tra:** Smoke test Python với `K=1,2,4,8`; các kích thước đều `(K, 3)`.

## [2026-12-14 21:36] - backend/src/kmeans_rgb.py (review)
- **Phần sửa/thêm:** `fit_kmeans_sklearn`
- **Đã làm gì:** Rà soát wrapper `KMeans`; không sửa code lõi.
- **Lý do:** Xác nhận wrapper nhận cả init mảng và chuỗi.
- **Kiểm tra:** Smoke test truyền kết quả Wu (`ndarray`) và chuỗi `k-means++`/`random` qua luồng nén.

## [2026-12-14 21:36] - backend/src/init_methods.py (review)
- **Phần sửa/thêm:** `get_init_param`
- **Đã làm gì:** Rà soát ba chế độ khởi tạo và chế độ không hợp lệ; không sửa code lõi.
- **Lý do:** Bảo vệ phần nối tham số của pipeline.
- **Kiểm tra:** Smoke test đủ `wu_init`, `k-means++`, `random` và `invalid` đều có kết quả/ngoại lệ mong đợi.

## [2026-12-14 21:36] - backend/src/compressor.py (review)
- **Phần sửa/thêm:** `compress_image`
- **Đã làm gì:** Rà soát chuỗi NNI → khởi tạo → KMeans → ánh xạ → lưu → đánh giá; không sửa code lõi.
- **Lý do:** Xác nhận luồng nén hoàn chỉnh.
- **Kiểm tra:** Nén ảnh mẫu thành công, kết quả có `mse`, `psnr_db`, `orig_kb`, `comp_kb`, `time_ms`.

## [2026-12-14 21:36] - backend/src/sampling.py (review)
- **Phần sửa/thêm:** `downsample_nni`
- **Đã làm gì:** Rà soát điều kiện `0 < df <= 1` và NNI; không sửa code lõi.
- **Lý do:** Xác nhận giá trị biên và kích thước đầu ra.
- **Kiểm tra:** `df=1.0,0.5,0.25` hợp lệ; `df=0,-0.1,1.1` đều ném `ValueError`.

## [2026-12-14 21:36] - backend/src/metrics.py (review)
- **Phần sửa/thêm:** `evaluate_image`
- **Đã làm gì:** Rà soát MSE, PSNR, dung lượng file và thời gian; không sửa code lõi.
- **Lý do:** Xác nhận các chỉ số được trả về cho giao diện.
- **Kiểm tra:** Luồng nén và benchmark trả về đầy đủ ba giá trị dung lượng/chất lượng/thời gian.

## [2026-12-14 21:36] - backend/experiments/run_benchmark.py (review)
- **Phần sửa/thêm:** ma trận benchmark `df × init_mode × K`
- **Đã làm gì:** Chạy toàn bộ kịch bản thực nghiệm hiện có; không sửa code lõi.
- **Lý do:** Xác nhận benchmark chạy hết các tổ hợp.
- **Kiểm tra:** Chạy thành công 36 tổ hợp với `df=[1.0,0.5,0.25]`, `mode=[wu_init,k-means++,random]`, `K=[8,16,32,64]`.

## [2026-12-14 21:36] - package.json (ui)
- **Phần sửa/thêm:** cấu hình npm/Vite/React/Bootstrap
- **Đã làm gì:** Khởi tạo manifest cho ứng dụng frontend.
- **Lý do:** Cung cấp công cụ build và thư viện giao diện theo yêu cầu.
- **Kiểm tra:** `npm install` thành công với 68 package và 0 lỗi bảo mật được npm báo cáo.

## [2026-12-14 21:36] - frontend/src/api/compressApi.js (ui)
- **Phần sửa/thêm:** `getApiBaseUrl`, `compressImage`
- **Đã làm gì:** Thêm FormData, cấu hình base URL từ `VITE_API_BASE_URL`, xử lý lỗi mạng/HTTP và chuẩn hóa URL ảnh.
- **Lý do:** Tách giao tiếp API khỏi các component và hỗ trợ phản hồi backend khác tên trường.
- **Kiểm tra:** Mock Node kiểm tra 2/2 trường hợp: phản hồi thành công và HTTP lỗi.

## [2026-12-14 21:36] - frontend/src/components/Navbar.jsx (ui)
- **Phần sửa/thêm:** `Navbar`
- **Đã làm gì:** Tạo thanh điều hướng Bootstrap với tên đề tài và hai nút chuyển trang.
- **Lý do:** Cho phép truy cập Landing Page và trang thử nén mà không cần tài khoản.
- **Kiểm tra:** Cấu trúc component Bootstrap được build cùng ứng dụng ở bước kiểm tra cuối.

## [2026-12-14 21:36] - frontend/src/pages/LandingPage.jsx (ui)
- **Phần sửa/thêm:** `LandingPage`
- **Đã làm gì:** Giới thiệu bài toán, NNI, khởi tạo Wu/K-Means++ và các chỉ số đánh giá; thêm CTA.
- **Lý do:** Tạo trang giới thiệu rõ pipeline và dẫn người dùng đến trang test.
- **Kiểm tra:** Nội dung và nút CTA được build cùng ứng dụng ở bước kiểm tra cuối.

## [2026-12-14 21:36] - frontend/src/components/ConfigSidebar.jsx (ui)
- **Phần sửa/thêm:** `ConfigSidebar`
- **Đã làm gì:** Thêm chọn K, bật/tắt NNI và df, bật/tắt Wu, nút nén/reset và khóa điều khiển khi loading.
- **Lý do:** Cung cấp đầy đủ cấu hình nén mà không đưa chế độ random lên giao diện.
- **Kiểm tra:** Build production thành công; playground render đủ điều khiển.

## [2026-12-14 21:36] - frontend/src/components/ImageComparisonStage.jsx (ui)
- **Phần sửa/thêm:** `ImageComparisonStage`
- **Đã làm gì:** Thêm chọn/kéo thả ảnh, xem trước file gốc, thông tin dung lượng và khu vực xem ảnh nén/loading.
- **Lý do:** Tạo vùng so sánh trực quan hai trạng thái ảnh theo yêu cầu.
- **Kiểm tra:** Build production thành công; hai khung ảnh hiển thị trên playground.

## [2026-12-14 21:36] - frontend/src/components/MetricsSidebar.jsx (ui)
- **Phần sửa/thêm:** `MetricsSidebar`
- **Đã làm gì:** Hiển thị MSE, PSNR, dung lượng gốc/nén, thời gian và cấu hình đã chọn; trạng thái rỗng dùng dấu em dash.
- **Lý do:** Cung cấp dashboard chỉ số ngay bên cạnh khu vực ảnh.
- **Kiểm tra:** Build production thành công; metrics và cấu hình rỗng ban đầu hiển thị.

## [2026-12-14 21:36] - frontend/src/pages/CompressPlayground.jsx (ui)
- **Phần sửa/thêm:** `CompressPlayground`
- **Đã làm gì:** Quản lý file, cấu hình, loading, lỗi, kết quả và ghép ba sidebar/stage.
- **Lý do:** Nối luồng chọn ảnh → gọi API → hiển thị ảnh nén và metrics.
- **Kiểm tra:** Build production thành công; luồng giao diện được bao phủ bởi test UI.

## [2026-12-14 21:36] - frontend/src/App.jsx (ui)
- **Phần sửa/thêm:** `App`
- **Đã làm gì:** Nối Navbar, LandingPage và CompressPlayground bằng state điều hướng nội bộ.
- **Lý do:** Hoàn thành cấu trúc ứng dụng React và chuyển trang mà không cần router/thư viện tài khoản.
- **Kiểm tra:** Build production thành công; điều hướng CTA đã được kiểm tra trên browser.

## [2026-12-14 21:36] - frontend/src/main.jsx, frontend/src/styles.css, index.html (ui)
- **Phần sửa/thêm:** entry React, stylesheet và HTML root
- **Đã làm gì:** Nạp Bootstrap CSS/JS, mount `App`, và thiết lập bố cục landing/playground.
- **Lý do:** Hoàn chỉnh phần khởi chạy và phong cách giao diện.
- **Kiểm tra:** `npm run build` thành công, Vite tạo `dist/index.html` và bundle CSS/JS; dev server trả HTTP 200 tại `127.0.0.1:5173`.

## [2026-12-14 21:47] - vite.config.js (fix)
- **Phần sửa/thêm:** cấu hình Vite React plugin
- **Đã làm gì:** Bật `@vitejs/plugin-react` để JSX được transform đúng trong dev server và build.
- **Lý do:** Browser test phát hiện runtime `React is not defined` dù build trước đó thành công.
- **Kiểm tra:** `npm run build` thành công; khởi động lại dev server, Landing Page render được và CTA chuyển sang playground hiển thị đủ cấu hình, hai khung ảnh, metrics.

## [2026-12-14 21:55] - package.json, package-lock.json (test)
- **Phần sửa/thêm:** scripts kiểm thử và devDependencies
- **Đã làm gì:** Thêm Vitest/Testing Library, `test`, `test:backend` và `test:all`.
- **Lý do:** Tạo điểm chạy thống nhất cho test React/API và Python backend.
- **Kiểm tra:** `npm run test:all` đạt 13/13 test; `npm run build` thành công; `npm audit` báo 0 lỗ hổng.

## [2026-12-14 21:55] - backend/tests/test_pipeline.py (test)
- **Phần sửa/thêm:** bộ test backend bằng `unittest`
- **Đã làm gì:** Thêm kiểm tra lấy mẫu NNI, khởi tạo tâm, KMeans, ánh xạ palette, metrics và nén ảnh qua file tạm.
- **Lý do:** Bảo vệ hành vi của thuật toán và pipeline mà không đụng vào source lõi.
- **Kiểm tra:** `npm run test:backend` chạy thành công, 8/8 test đạt.

## [2026-12-14 21:55] - frontend/src/api/compressApi.test.js (test)
- **Phần sửa/thêm:** test API adapter `compressImage`
- **Đã làm gì:** Kiểm tra payload FormData, base URL, chuẩn hóa URL output, HTTP/network error và thiếu file.
- **Lý do:** Bảo vệ giao tiếp frontend với dịch vụ nén độc lập với backend HTTP chưa có trong dự án.
- **Kiểm tra:** `npm test` đạt 3/3 test API.

## [2026-12-14 21:55] - frontend/src/pages/CompressPlayground.test.jsx (test)
- **Phần sửa/thêm:** test `CompressPlayground`
- **Đã làm gì:** Kiểm tra khóa/mở nút nén theo trạng thái file, luồng upload → kết quả ảnh/chỉ số và thông báo lỗi dịch vụ.
- **Lý do:** Bao phủ thao tác chính người dùng trên UI mà không phụ thuộc backend HTTP.
- **Kiểm tra:** `npm test` đạt 2/2 test UI; tổng frontend đạt 5/5 test.

## [2026-12-14 21:55] - README.md (docs)
- **Phần sửa/thêm:** mục 5.5 "Chạy bộ kiểm thử"
- **Đã làm gì:** Ghi lại lệnh cài dependency và chạy riêng frontend/backend hoặc toàn bộ test.
- **Lý do:** Giúp contributor chạy lại bộ test mới dễ dàng.
- **Kiểm tra:** Các lệnh tài liệu tương ứng scripts trong `package.json`.

## [2026-12-14 21:55] - .gitignore (chore)
- **Phần sửa/thêm:** quy tắc loại trừ frontend artifacts
- **Đã làm gì:** Bỏ qua `node_modules/`, `dist/` và `coverage/`.
- **Lý do:** Không đưa dependency cài tại chỗ, build output và test reports vào source control.
- **Kiểm tra:** Xác nhận các đường dẫn tương ứng bị git ignore.

## [2026-12-14 21:55] - package.json (fix)
- **Phần sửa/thêm:** phiên bản Vitest
- **Đã làm gì:** Nâng Vitest lên nhánh đã vá advisory hiện được npm audit phát hiện.
- **Lý do:** Tránh đưa dependency test có advisory critical vào bộ test mới.
- **Kiểm tra:** Vitest 5.1.2 chạy đạt; yêu cầu Node 22.12+ và Vite 6.4+, tương thích với Node 24 và Vite 6.4.6 hiện tại.

## [2026-12-14 22:17] - backend/requirements.txt (feat)
- **Phần sửa/thêm:** dependency manifest backend/API
- **Đã làm gì:** Khai báo FastAPI, Uvicorn, multipart upload, thư viện thuật toán và HTTP test client.
- **Lý do:** Chuẩn bị runtime và test cho API nén ảnh thực.
- **Kiểm tra:** Đã cài thành công; FastAPI server và integration test hoạt động.

## [2026-12-14 22:17] - backend/api.py (feat)
- **Phần sửa/thêm:** `health_check`, `compress_uploaded_image`
- **Đã làm gì:** Thêm API upload ảnh, xác thực đầu vào, gọi pipeline nén và trả metrics cùng ảnh dạng data URL.
- **Lý do:** Frontend cần endpoint thật thay vì nhận 404 từ Vite.
- **Kiểm tra:** API integration test đạt; browser upload ảnh 400×250 và nhận ảnh cùng kích thước. Kết quả: MSE 38.1782, PSNR 32.31 dB, 14.99→15.78 KB, 92.27 ms.

## [2026-12-14 22:17] - vite.config.js (feat)
- **Phần sửa/thêm:** proxy API dev
- **Đã làm gì:** Chuyển yêu cầu `/api/*` từ Vite sang FastAPI tại `127.0.0.1:8000`.
- **Lý do:** Cho phép UI dùng cùng-origin API trong môi trường phát triển.
- **Kiểm tra:** Browser request qua proxy thành công; production build vẫn đạt.

## [2026-12-14 22:17] - package.json (feat)
- **Phần sửa/thêm:** script `dev:api`
- **Đã làm gì:** Thêm lệnh khởi chạy FastAPI/Uvicorn từ thư mục gốc.
- **Lý do:** Giúp phát triển frontend và API song song bằng hai terminal.
- **Kiểm tra:** `npm run dev:api` khởi động server; `/api/health` trả `{"status":"ok"}`.

## [2026-12-14 22:17] - backend/tests/test_api.py (test)
- **Phần sửa/thêm:** integration tests cho `/api/health` và `/api/compress`
- **Đã làm gì:** Kiểm tra nén ảnh upload trả ảnh data URL/metrics và từ chối file/tuỳ chọn không hợp lệ bằng HTTPX ASGI transport.
- **Lý do:** Đảm bảo route HTTP nối đúng với pipeline nén thật.
- **Kiểm tra:** `npm run test:backend` đạt 12/12 test; toàn suite đạt 17/17; không dùng TestClient deprecated.

## [2026-12-14 22:17] - README.md (docs)
- **Phần sửa/thêm:** mục Web demo React + FastAPI
- **Đã làm gì:** Hướng dẫn cài dependency và chạy API/frontend bằng hai terminal.
- **Lý do:** Làm rõ cách khởi chạy đầy đủ luồng web.
- **Kiểm tra:** Lệnh khớp với requirements, npm scripts và proxy cấu hình; production build thành công.

## [2026-12-15 09:00] - HANDOVER.md (docs)
- **Phần sửa/thêm:** tài liệu bàn giao đủ 7 phần theo `AGENT_HANDOVER_SPEC.md`
- **Đã làm gì:** Ghi tổng quan, kiến trúc, luồng dữ liệu, quyết định/rủi ro, quickstart, prompt dùng agent và checklist onboarding.
- **Lý do:** Giúp lập trình viên mới nắm dự án và tự xác minh luồng nén nhanh chóng.
- **Kiểm tra:** Nội dung được đối chiếu với source, test scripts và trạng thái test/build đã chạy.