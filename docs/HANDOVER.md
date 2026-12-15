# Tài liệu bàn giao — Color Image Compression

Tài liệu này mô tả trạng thái hiện tại của dự án, đường đi dữ liệu chính và các bước để người tiếp nhận tự chạy, kiểm chứng, rồi dùng agent đào sâu có kiểm soát.

## 1. Tóm tắt cốt lõi dự án

### Bài toán và giá trị

Dự án lượng tử hóa ảnh RGB bằng phân cụm K-Means: giảm số màu của ảnh xuống `K` tâm cụm, sau đó ánh xạ mọi pixel gốc về màu gần nhất trong palette. Giảm mẫu ảnh bằng Nearest Neighbor Interpolation (NNI) trước khi fit giúp giảm số pixel dùng để tìm palette; ảnh đầu ra vẫn giữ nguyên chiều rộng và chiều cao.

### Trọng tâm và phần phụ trợ

- **Cốt lõi:** `backend/src/` thực hiện lấy mẫu NNI, khởi tạo tâm, K-Means, ánh xạ palette và tính metrics.
- **Điểm nối HTTP:** `backend/api.py` nhận ảnh/cấu hình, gọi pipeline và trả ảnh dạng data URL cùng metrics.
- **Giao diện:** `frontend/src/` cung cấp trang giới thiệu và playground chọn ảnh/cấu hình/xem kết quả.
- **Thí nghiệm:** `backend/experiments/run_benchmark.py` chạy ma trận các cấu hình với ảnh mẫu; đây là script benchmark hiện tại, không phải HTTP server.

### Công nghệ

| Phần | Công nghệ |
|---|---|
| Thuật toán | Python, NumPy, scikit-learn `KMeans`, Pillow |
| API | FastAPI, Uvicorn, `python-multipart` |
| UI | React, Vite, Bootstrap |
| Kiểm thử | Python `unittest`, Vitest, Testing Library, HTTPX ASGI transport |

## 2. Bản đồ kiến trúc và cây thư mục

```text
.
├── backend/
│   ├── api.py                      # FastAPI: /api/health, /api/compress
│   ├── requirements.txt            # Dependency Python cho API và thuật toán
│   ├── src/
│   │   ├── compressor.py           # Pipeline nén; map_to_palette, compress_image
│   │   ├── sampling.py             # downsample_nni
│   │   ├── init_methods.py         # Chọn chế độ khởi tạo
│   │   ├── wu_init_methods.py      # Chia hộp màu và tạo tâm Wu
│   │   ├── kmeans_rgb.py           # Adapter sklearn KMeans
│   │   └── metrics.py              # MSE, PSNR, kích thước file, thời gian
│   ├── tests/
│   │   ├── test_api.py             # HTTP integration tests
│   │   └── test_pipeline.py        # Unit/pipeline tests
│   ├── experiments/
│   │   └── run_benchmark.py        # Ma trận benchmark mẫu
│   └── data/
│       ├── Input/                  # Ảnh mẫu đầu vào
│       └── output/                 # Ảnh benchmark đã có trong workspace
├── frontend/
│   └── src/
│       ├── main.jsx                # React entry, Bootstrap, stylesheet
│       ├── App.jsx                 # Điều hướng landing/playground
│       ├── api/compressApi.js      # Gửi multipart và chuẩn hóa phản hồi
│       ├── components/             # Navbar, cấu hình, so sánh ảnh, metrics
│       └── pages/                  # LandingPage, CompressPlayground và UI tests
├── docs/
│   ├── CHANGE_LOG_SPEC.md          # Rào chắn/quy ước triển khai
│   ├── CHANGE_LOG.md               # Nhật ký thay đổi theo quy ước dự án
│   ├── AGENT_HANDOVER_SPEC.md      # Đặc tả cho tài liệu bàn giao
|   └── HANDOVER.md                 # Tài liệu bàn giao dự án
├── index.html                      # HTML root của Vite
├── vite.config.js                  # React plugin và proxy /api → localhost:8000
├── package.json                    # Scripts frontend, API và test
└── README.md                       # Tài liệu tổng quan và quickstart
```

Điểm vào để lần theo ứng dụng là `frontend/src/main.jsx` cho trình duyệt và `backend/api.py` cho HTTP. Để lần theo phép nén trực tiếp, bắt đầu ở `backend/src/compressor.py::compress_image`.

## 3. Luồng chạy và vòng đời dữ liệu

```text
File ảnh (browser)
  → FormData: image, K, df, init_mode
  → POST /api/compress (Vite proxy trong dev)
  → FastAPI kiểm tra kích thước, format và tham số
  → file tạm → compress_image(...)
  → JSON metrics + compressed_url dạng data:image/...;base64,...
  → React hiển thị ảnh và các metrics
```

| Chặng | Module/hàm | Dữ liệu vào → ra |
|---|---|---|
| Chọn ảnh | `ImageComparisonStage` | `File` từ input/kéo thả; tạo object URL preview cục bộ |
| Gửi yêu cầu | `compressImage` trong `frontend/src/api/compressApi.js` | Multipart `image`, `K`, `df`, `init_mode`; nhận JSON và chuẩn hóa `compressed_url` |
| Kiểm tra HTTP | `backend/api.py::compress_uploaded_image` | `UploadFile` và Form fields; chỉ chấp nhận JPEG/PNG/WebP/BMP, `K ∈ {8,16,32,64}`, `0 < df <= 1`, hai chế độ khởi tạo trên UI |
| Đọc và lấy mẫu | `compress_image` → `downsample_nni` | Ảnh RGB `(H,W,3)` uint8 → ảnh mẫu RGB `(round(H·df), round(W·df),3)` (ít nhất 1 pixel mỗi chiều) |
| Fit palette | `get_init_param` → `fit_kmeans_sklearn` | Pixel mẫu reshape thành `X: (N,3)` float64; KMeans trả `palette: (K,3)` |
| Ánh xạ ngược | `map_to_palette` | Tất cả pixel ảnh gốc được gán về tâm gần nhất; ảnh đầu ra uint8 `(H,W,3)` |
| Lưu/đánh giá | `evaluate_image` | Ảnh nén lưu cùng format nguồn; metrics gồm `mse`, `psnr_db`, `orig_kb`, `comp_kb`, `time_ms` |
| Trả UI | API → `CompressPlayground` | JSON có metrics và data URL; component hiển thị ảnh kết quả, cấu hình và chỉ số |

`compress_image` bắt đầu đo thời gian trước lúc đọc ảnh, nên `time_ms` tính cả đọc, nén, lưu và đo metrics. `orig_kb`/`comp_kb` là kích thước file trên đĩa theo cùng format, không phải tỷ lệ nén lossless bảo đảm giảm.

## 4. Quyết định thiết kế và vùng nhạy cảm

- `df` là hệ số tỉ lệ cho **cả chiều rộng lẫn chiều cao**; vì thế số pixel mẫu xấp xỉ `df²` lần ảnh gốc. Chẳng hạn `df=0.5` còn khoảng một phần tư pixel.
- NNI lấy mẫu pixel hiện có, không nội suy màu mới. Chất lượng đầu ra phụ thuộc palette học từ ảnh mẫu và số tâm `K`.
- Wu trong code hiện tại là phương pháp chia các hộp điểm theo trục có biên độ lớn nhất rồi lấy trung bình; không nên hiểu đây là một triển khai histogram Wu đầy đủ nếu chưa kiểm tra thuật toán.
- Chế độ “Khởi tạo Wu” tắt trên UI sẽ dùng `"k-means++"`. `random` có trong helper backend/benchmark nhưng không hiển thị trong UI/API.
- Ảnh đầu ra giữ format nguồn. Với JPEG, mã hóa JPEG lần nữa có thể làm file nén lớn hơn file gốc; giá trị `comp_kb > orig_kb` không nhất thiết là lỗi pipeline.
- API có giới hạn đọc upload 20 MiB, giới hạn pixel 25 megapixel và danh sách format cho phép. Thay đổi giới hạn cần xem xét bộ nhớ/thời gian xử lý.
- API trả ảnh nhúng Base64 trong JSON. Cách này thuận tiện cho demo nhưng phản hồi có thể lớn; nếu triển khai nhiều người dùng/ảnh lớn, cân nhắc lưu file có thời hạn và trả URL thay vì data URL.
- Endpoint khai báo `async`, nhưng hàm nén scikit-learn chạy đồng bộ trong request. Tải đồng thời có thể chiếm event loop; trước khi tối ưu cần đo tải và chuyển tác vụ CPU sang thread/process phù hợp.
- `KMeans` nhận dữ liệu mẫu có thể chứa ít pixel hoặc màu trùng; sklearn có thể phát cảnh báo số distinct clusters thấp hơn `K`, dù API vẫn yêu cầu `K` thuộc danh sách cho phép.
- Các file thuật toán lõi cần bảo vệ khi làm UI: `sampling.py`, `wu_init_methods.py`, `init_methods.py`, `kmeans_rgb.py`, `metrics.py`, `compressor.py` và `experiments/run_benchmark.py`. Quy ước yêu cầu mỗi lượt tập trung một file, thống nhất phương án trước khi code và cập nhật `CHANGE_LOG.md` sau mỗi file. Xem thêm [REQUIREMENT.md](./REQUIREMENT.md).

## 5. Khởi chạy và kiểm chứng nhanh

### Dựng môi trường

Yêu cầu Python tương thích các packages trong `backend/requirements.txt` và Node.js tương thích phiên bản Vite/Vitest trong lockfile.

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r backend/requirements.txt
npm install
```

Chạy hai lệnh sau trong **hai terminal** tại thư mục gốc:

```bash
npm run dev:api
```

```bash
npm run dev
```

Mở `http://localhost:5173`, vào **Test nén ảnh**, chọn ảnh, chọn cấu hình và bấm **Nén ảnh**. Vite proxy chuyển `/api` sang FastAPI `127.0.0.1:8000`.

### Smoke check và test

```bash
curl -fsS http://127.0.0.1:8000/api/health
npm run test:all
npm run build
```

Kết quả mong đợi của health check là `{"status":"ok"}`. Tại lần bàn giao, đã xác nhận frontend 5 test + backend 12 test = **17 test đạt**, build production thành công và thao tác browser upload → nén → xem ảnh/metrics chạy thật. Đây là trạng thái kiểm tra tại thời điểm ghi tài liệu, không phải cam kết trên mọi máy.

### Lỗi thường gặp

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Nút nén không hoạt động | Chưa chọn file ảnh hợp lệ | Chọn file có MIME `image/*`; nút chỉ được bật khi có file |
| HTTP 404 ở `/api/compress` | API chưa chạy hoặc Vite chưa khởi động lại sau thay đổi proxy | Chạy `npm run dev:api`; khởi động lại `npm run dev` |
| Kết nối API thất bại | Sai host/port hoặc backend chưa cài packages | Kiểm tra `curl http://127.0.0.1:8000/api/health`; cài `backend/requirements.txt` |
| HTTP 415 | File hỏng hoặc format không được hỗ trợ | Dùng JPEG, PNG, WebP hoặc BMP hợp lệ |
| HTTP 413 | File lớn hơn 20 MiB hoặc ảnh lớn hơn 25 megapixel | Giảm dung lượng/độ phân giải ảnh |
| Kết quả không giảm dung lượng | JPEG encode lại hoặc cấu trúc ảnh không nén tốt hơn | So sánh MSE/PSNR và kích thước; không giả định luôn nhỏ hơn |
| Port đã được sử dụng | Server cũ vẫn chạy | Dừng process/server cũ hoặc đổi port và cập nhật Vite proxy đồng bộ |

## 6. Cẩm nang dùng Agent khi tiếp nhận

### Prompt có thể dùng ngay

- “Trace luồng dữ liệu từ file ảnh người dùng chọn đến JSON `/api/compress`; chỉ rõ từng file, hàm và kiểu dữ liệu sau mỗi chặng.”
- “Giải thích `compress_image` từ đầu đến cuối, kèm hình dạng mảng RGB trước/sau NNI và cách ánh xạ về palette.”
- “Với thay đổi tôi dự định làm ở `<file/hàm>`, hãy chỉ ra các call site, giả định và test liên quan; chưa sửa code.”
- “Viết test nhỏ kiểm chứng `<hành vi>` trước khi sửa; nêu input, expected output và cách chạy test.”
- “Rà soát xử lý đầu vào ở `backend/api.py`; phân biệt lỗi đã được chặn với rủi ro còn lại, không thay đổi file lõi.”
- “So sánh MSE/PSNR/dung lượng của hai cấu hình trên cùng một ảnh mẫu; giải thích vì sao dung lượng có thể tăng.”

### Hỏi theo lớp để không quá tải

1. **Tổng quan:** hỏi bài toán, điểm vào và các module chính.
2. **Luồng:** yêu cầu trace một input cụ thể qua API/thuật toán/UI, kèm cấu trúc dữ liệu.
3. **File/hàm:** chọn một module, hỏi trách nhiệm, contract và điều kiện biên.
4. **Nhánh khó:** trích hàm/đoạn cụ thể để agent giải thích bằng ví dụ nhỏ.
5. **Trước khi sửa:** yêu cầu xác định test, rủi ro, file dự kiến chạm và phương án; thống nhất hướng rồi mới yêu cầu code.
6. **Sau khi sửa:** yêu cầu chạy đúng test/build, đọc diff và cập nhật changelog cho từng file theo quy ước.

Hạn chế prompt rộng kiểu “giải thích toàn bộ codebase”; chia theo lớp và yêu cầu agent dẫn chứng file/hàm để câu trả lời kiểm chứng được.

## 7. Lộ trình tự kiểm tra và câu hỏi xác nhận hiểu bài

### 30–60 phút đầu

1. Cài dependency Python/Node và chạy health check.
2. Chạy `npm run test:all`, nhận biết test backend và frontend đang bảo vệ phần nào.
3. Mở giao diện, chọn ảnh nhỏ, thử `K=8/16`, `df=1.0/0.5`, Wu bật/tắt; so sánh ảnh và metrics.
4. Đọc lần lượt `backend/api.py`, `compressor.py`, `sampling.py`, `init_methods.py`, `kmeans_rgb.py`, `metrics.py`.
5. Theo dõi request trong DevTools Network: multipart request, JSON response và data URL ảnh đầu ra.
6. Trước thay đổi đầu tiên, đọc `REQUIREMENT.md`, xác định một file mục tiêu và test sẽ chạy.

### Tự hỏi để xác nhận hiểu

1. `df=0.5` làm thay đổi số pixel mẫu và độ phân giải ảnh đầu ra như thế nào?
2. Vì sao clustering chạy trên ảnh đã lấy mẫu nhưng metrics và mapping lại dùng ảnh gốc?
3. `K`, `df`, `init_mode` đi từ component nào qua HTTP đến hàm nào?
4. Vì sao `comp_kb` có thể lớn hơn `orig_kb`, và điều đó có nói lên MSE/PSNR không?
5. API đang giới hạn những format/kích thước/giá trị cấu hình nào, và trả ảnh đầu ra dưới dạng gì?
6. Nếu thay cách chia hộp Wu, cần test những hành vi nào và file nào phải được ghi vào changelog?