# 🎨 Color Image Compression Using K-Means Clustering (Nén ảnh màu bằng phân cụm K-Means)

[![Python](https://img.shields.io/badge/Python-3.9%2B-blue.svg)](https://www.python.org/)
[![NumPy](https://img.shields.io/badge/NumPy-Vectorized-013243.svg)](https://numpy.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Course](https://img.shields.io/badge/Course-Machine%20Learning-orange.svg)](#)

> **Đồ án cuối kỳ môn Học máy (Machine Learning)**  
> **Đề tài:** *Xây dựng thuật toán nén ảnh màu bằng K-means Clustering (Color Image Quantization and Compression via K-Means Clustering)*  
> **Bài báo tham chiếu nền tảng:** Frackiewicz, M., Mandrella, A., & Palus, H. (2019). *Fast Color Quantization by K-Means Clustering Combined with Image Sampling*. Symmetry, 11(8), 963.

---

## 📑 Mục lục

1. [Giới thiệu & Bài toán](#-1-giới-thiệu--bài-toán)
2. [Cơ sở lý thuyết & Bài báo tham chiếu](#-2-cơ-sở-lý-thuyết--bài-báo-tham-chiếu)
3. [Mô hình IPO & Luồng xử lý (Pipeline)](#-3-mô-hình-ipo--luồng-xử-lý-pipeline)
4. [Cấu trúc thư mục dự án](#-4-cấu-trúc-thư-mục-dự-án)
5. [Cài đặt & Hướng dẫn sử dụng](#-5-cài-đặt--hướng-dẫn-sử-dụng)
6. [Thiết kế thực nghiệm & Chỉ số đánh giá](#-6-thiết-kế-thực-nghiệm--chỉ-số-đánh-giá)
7. [Ví dụ kết quả thực nghiệm mẫu](#-7-ví-dụ-kết-quả-thực-nghiệm-mẫu)
8. [Quy ước phát triển & Git Commit Convention](#-8-quy-ước-phát-triển--git-commit-convention)
9. [Tài liệu tham khảo](#-9-tài-liệu-tham-khảo)

---

## 🎯 1. Giới thiệu & Bài toán

### 1.1. Bối cảnh và Động lực
Trong xử lý ảnh số và lưu trữ dữ liệu đa phương tiện, một bức ảnh màu chuẩn 24-bit trong không gian **RGB** có thể biểu diễn tới $2^{24} = 16.777.216$ sắc thái màu khác nhau, với mỗi điểm ảnh (pixel) chiếm 3 byte (8 bit cho mỗi kênh Đỏ - Lục - Lam). Khi kích thước ảnh lên tới hàng trăm nghìn hoặc hàng triệu pixel, chi phí lưu trữ và băng thông truyền tải tăng lên đáng kể.

**Lượng tử hóa màu (Color Quantization)** là kỹ thuật giảm số lượng màu phân biệt trong ảnh xuống còn $K$ màu đại diện (bảng màu / *color palette*, ví dụ $K \in \{8, 16, 32, 64\}$) sao cho ảnh tái tạo vẫn giữ được cấu trúc thị giác gần nhất với ảnh gốc. Dưới góc nhìn **Học máy không giám sát (Unsupervised Learning)**, đây chính là bài toán **phân cụm dữ liệu 3 chiều** trên không gian màu RGB.

### 1.2. Mục tiêu của dự án
* **Cài đặt thuật toán K-means trên không gian màu RGB:** Tự xây dựng vòng lặp phân cụm tối ưu hóa tổng bình phương khoảng cách Euclidean (sử dụng tính toán vector hóa trên `NumPy` để đảm bảo hiệu năng).
* **Tích hợp cải tiến từ bài báo khoa học:** Áp dụng kỹ thuật giảm mẫu ảnh bằng nội suy láng giềng gần nhất (**Nearest Neighbor Interpolation - NNI**) theo hệ số $df$ trước bước khởi tạo và phân cụm nhằm tăng tốc độ tính toán trên ảnh lớn mà không sinh ra màu giả.
* **Thực nghiệm đa mức độ nén:** Thử nghiệm hệ thống với các giá trị $K \in \{8, 16, 32, 64\}$ trên nhiều loại ảnh khác nhau (ảnh chân dung, ảnh nhiều chi tiết tần số cao, ảnh chuyển sắc mượt).
* **Đánh giá toàn diện trong cùng định dạng tệp:** So sánh đồng thời **chất lượng ảnh** (MSE, PSNR), **dung lượng tệp tin** (KB/MB khi lưu cùng định dạng `.png`/`.bmp`), **thời gian thực thi** (ms) và **trực quan thị giác**.

---

## 🧠 2. Cơ sở lý thuyết & Bài báo tham chiếu

### 2.1. Bài toán tối ưu của K-Means trên ảnh màu RGB
Một bức ảnh màu kích thước $H \times W$ được biểu diễn thành tập $N = H \times W$ điểm dữ liệu trong không gian 3 chiều:
$$X = [\mathbf{x}_1, \mathbf{x}_2, \dots, \mathbf{x}_N] \in \mathbb{R}^{3 \times N}, \quad \mathbf{x}_i = (R_i, G_i, B_i)^T$$

Thuật toán K-means tìm ma trận tâm cụm (bảng màu) $M = [\mathbf{m}_1, \mathbf{m}_2, \dots, \mathbf{m}_K] \in \mathbb{R}^{3 \times K}$ và ma trận gán nhãn $Y \in \{0, 1\}^{N \times K}$ để cực tiểu hóa hàm mất mát:
$$\mathcal{L}(Y, M) = \sum_{i=1}^{N} \sum_{j=1}^{K} y_{ij} \|\mathbf{x}_i - \mathbf{m}_j\|_2^2 \quad \text{với } \sum_{j=1}^{K} y_{ij} = 1, \; \forall i$$

Hai bước cập nhật luân phiên được thực hiện cho đến khi hội tụ:
1. **Bước gán cụm (Assignment):**
   $$y_{ik} = \begin{cases} 1, & \text{nếu } k = \arg\min_{l \in \{1,\dots,K\}} \|\mathbf{x}_i - \mathbf{m}_l\|_2^2 \\ 0, & \text{ngược lại} \end{cases}$$
2. **Bước cập nhật tâm cụm (Update Centroids):**
   $$\mathbf{m}_k = \frac{\sum_{i=1}^{N} y_{ik} \mathbf{x}_i}{\sum_{i=1}^{N} y_{ik}}$$

### 2.2. Cải tiến từ bài báo tham chiếu (Frackiewicz et al., 2019)
K-means truyền thống chạy trên toàn bộ $N$ pixel có độ phức tạp thời gian là $O(N \cdot K \cdot d \cdot I_{\text{iter}})$ (với $d = 3$). Bài báo tham chiếu đề xuất cải tiến quy trình qua hai cơ chế chính:
* **Giảm mẫu ảnh bằng Nội suy Láng giềng Gần nhất (NNI):** Thu nhỏ ảnh gốc theo hệ số giảm mẫu $df \in (0, 1]$ trước khi tìm bảng màu. Vì NNI chỉ sao chép giá trị pixel lân cận gần nhất nên **không tạo ra giá trị màu mới**, bảo toàn phân bố màu gốc và giảm độ phức tạp bước tìm bảng màu xuống còn:
  $$O(df \cdot N \cdot K \cdot d \cdot I_{\text{iter}})$$
* **Khởi tạo tâm cụm ổn định / tất định:** Tránh tính bất định của khởi tạo ngẫu nhiên thuần túy bằng cách sử dụng khởi tạo có định hướng (`K-means++` hoặc phương pháp phân chia không gian màu theo phương sai kiểu Wu).
* **Ánh xạ ngược trên độ phân giải gốc:** Sau khi bảng $K$ màu hội tụ trên ảnh đã giảm mẫu, toàn bộ $N$ pixel của ảnh gốc được ánh xạ về màu gần nhất trong bảng màu để giữ nguyên độ phân giải không gian.

---

## 🔄 3. Mô hình IPO & Luồng xử lý (Pipeline)

### 3.1. Mô hình IPO (Input – Process – Output)

| Thành phần | Mô tả chi tiết |
| :--- | :--- |
| **Input (Đầu vào)** | • Ảnh màu RGB gốc kích thước $(H, W, 3)$.<br>• Số màu đại diện $K \in \{8, 16, 32, 64\}$.<br>• Hệ số giảm mẫu $df$ (ví dụ `1.0`, `0.5`, `0.25`, `0.125`), phương pháp khởi tạo (`kmeans++` / `random`), ngưỡng hội tụ `tol` và `max_iter`. |
| **Process (Xử lý)** | 1. Tiền xử lý ảnh thành mảng vector màu 3D; giảm mẫu NNI theo hệ số $df$ (nếu $df < 1$).<br>2. Khởi tạo $K$ tâm cụm ban đầu.<br>3. Lặp K-means (gán cụm Euclidean $\rightarrow$ cập nhật tâm trung bình) đến khi hội tụ.<br>4. Ánh xạ toàn bộ pixel của ảnh gốc về bảng $K$ màu.<br>5. Lưu ảnh đầu ra **cùng định dạng** với ảnh gốc và tính toán các độ đo đánh giá. |
| **Output (Đầu ra)** | • Ảnh màu đã lượng tử hóa/nén với tối đa $K$ màu sắc.<br>• Bảng màu $K \times 3$ (RGB) hội tụ.<br>• Báo cáo định lượng (MSE, PSNR, dung lượng file KB, tỷ lệ nén, thời gian chạy ms) và ảnh/biểu đồ đối chiếu trực quan. |

### 3.2. Sơ đồ luồng xử lý hệ thống

```text
+-----------------------+
|   Ảnh màu RGB gốc     |  Kích thước (H, W, 3), N = H * W pixels
+-----------+-----------+
            |
            +-----------------------------------------------+
            | (Giữ nguyên độ phân giải gốc cho bước ánh xạ) |
            v                                               |
+-----------------------+                                   |
|  1. Giảm mẫu NNI (DS) |  Hệ số df (1.0, 0.5, 0.25...)     |
+-----------+-----------+                                   |
            |                                               |
            v                                               |
+-----------------------+                                   |
| 2. Khởi tạo K tâm cụm |  K-means++ / Wu-init              |
+-----------+-----------+                                   |
            |                                               |
            v                                               |
+-----------------------+                                   |
| 3. Phân cụm K-Means   |  Lặp gán cụm & cập nhật tâm RGB   |
+-----------+-----------+                                   |
            |                                               |
            v                                               |
+-----------------------+                                   |
| Bảng màu (Palette Kx3)|                                   |
+-----------+-----------+                                   |
            |                                               |
            +-----------------------+-----------------------+
                                    |
                                    v
                        +-----------------------+
                        | 4. Ánh xạ ảnh gốc     |  Gán mỗi pixel gốc về màu gần nhất
                        +-----------+-----------+
                                    |
                                    v
                        +-----------------------+
                        | 5. Lưu & Đánh giá     |  Cùng định dạng -> MSE, PSNR, KB, ms
                        +-----------------------+
```

---

## 📁 4. Cấu trúc thư mục dự án

Dự án được tổ chức theo nguyên tắc **chia để trị**, tách biệt rõ lõi thuật toán học máy, kịch bản chạy thí nghiệm hàng loạt, giao diện demo trực quan và tài liệu báo cáo:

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

---

## ⚙️ 5. Cài đặt & Hướng dẫn sử dụng

### 5.1. Yêu cầu môi trường
* **Python:** Phiên bản `3.9` trở lên.
* **Thư viện:** `numpy`, `pillow`, `matplotlib`, `pandas` (và `streamlit` hoặc `tkinter` nếu chạy giao diện demo).

### 5.2. Cài đặt nhanh

```bash
# 1. Clone kho lưu trữ về máy
git clone https://github.com/<username>/ColorImageCompression.git
cd ColorImageCompression

# 2. Tạo và kích hoạt môi trường ảo (khuyên dùng)
python -m venv .venv
# Trên Windows:
.venv\Scripts\activate
# Trên Linux/macOS:
source .venv/bin/activate

# 3. Cài đặt các thư viện phụ thuộc
pip install -r requirements.txt
```

### 5.3. Chạy thực nghiệm từ dòng lệnh (CLI)

Chạy nén một ảnh bất kỳ với các mức màu chuẩn $K \in \{8, 16, 32, 64\}$ và lưu kết quả đồng định dạng:

```bash
python experiments/run_benchmark.py --input data/input/sample.png --k 8 16 32 64 --df 1.0 --format PNG
```

Thử nghiệm chế độ tăng tốc bằng giảm mẫu NNI ($df = 0.25$, tương đương giảm $1/4$ mỗi chiều hoặc lấy mẫu theo tỷ lệ diện tích):

```bash
python experiments/run_benchmark.py --input data/input/sample.png --k 8 16 32 64 --df 0.25 --format PNG
```

Xuất biểu đồ trực quan so sánh ảnh gốc và các phiên bản nén:

```bash
python experiments/plot_results.py --results data/output/benchmark_results.csv
```

### 5.4. Chạy giao diện Demo trực quan (GUI)

```bash
streamlit run app/demo_gui.py
```

### 5.5. Chạy Web demo (React + FastAPI)

Cài dependency backend và frontend:

```bash
python3 -m pip install -r backend/requirements.txt
npm install
```

Chạy API và frontend ở hai terminal riêng:

```bash
# Terminal 1
npm run dev:api

# Terminal 2
npm run dev
```

Mở `http://localhost:5173`. Vite chuyển tiếp các request `/api` tới FastAPI tại `127.0.0.1:8000`.

### 5.6. Chạy bộ kiểm thử

Cài dependency frontend trước khi chạy:

```bash
npm install
```

Chạy riêng bộ kiểm thử frontend hoặc backend, hay chạy toàn bộ:

```bash
npm test
npm run test:backend
npm run test:all
```

Test frontend dùng Vitest và mock dịch vụ HTTP; test backend dùng `unittest` và kiểm tra thuật toán cùng pipeline nén ảnh.

---

## 📊 6. Thiết kế thực nghiệm & Chỉ số đánh giá

### 6.1. Các độ đo đánh giá chất lượng và hiệu năng

1. **Sai số trung bình bình phương (Mean Squared Error - MSE):**
   $$\text{MSE} = \frac{1}{3HW} \sum_{i=1}^{H} \sum_{j=1}^{W} \left[ (R_{ij} - R_{ij}^*)^2 + (G_{ij} - G_{ij}^*)^2 + (B_{ij} - B_{ij}^*)^2 \right]$$
   Giá trị $\text{MSE}$ càng nhỏ chứng tỏ ảnh sau nén càng gần ảnh gốc (trùng với hàm mục tiêu tối ưu của K-means).

2. **Tỷ số tín hiệu cực đại trên nhiễu (Peak Signal-to-Noise Ratio - PSNR):**
   $$\text{PSNR} = 10 \cdot \log_{10} \left( \frac{\text{MAX}_I^2}{\text{MSE}} \right) \quad (\text{dB}), \quad \text{với } \text{MAX}_I = 255$$
   Giá trị $\text{PSNR}$ càng cao (thường $> 30\text{ dB}$) cho thấy chất lượng tái tạo thị giác càng tốt.

3. **Dung lượng tệp & Tỷ lệ kích thước trong cùng định dạng:**
   So sánh trực tiếp kích thước tệp tin (tính bằng KB) khi lưu ảnh gốc và ảnh sau lượng tử hóa dưới **cùng một định dạng** (`.png` hoặc `.bmp`).
   $$\text{Tỷ lệ dung lượng} = \frac{\text{Size}_{\text{compressed}}}{\text{Size}_{\text{original}}} \times 100\%$$
   *(Lưu ý kỹ thuật: Với định dạng nén không mất dữ liệu PNG, việc giảm số màu $K$ làm tăng tính lặp lại của các mẫu pixel, giúp bộ nén DEFLATE hoạt động hiệu quả hơn; tuy nhiên mức giảm thực tế còn phụ thuộc vào độ phức tạp kết cấu không gian của từng bức ảnh).*

4. **Thời gian thực thi & Hệ số tăng tốc (Speedup):**
   $$\text{Speedup} = \frac{T_{df = 1.0}}{T_{df < 1.0}}$$

---

## 📈 7. Ví dụ kết quả thực nghiệm mẫu

Bảng dưới đây minh họa xu hướng biến thiên điển hình trên một ảnh màu chuẩn $512 \times 512$ (định dạng `PNG`, $df = 1.0$):

| Cấu hình | Số màu ($K$) | MSE $\downarrow$ | PSNR (dB) $\uparrow$ | Dung lượng (KB) $\downarrow$ | Tỷ lệ dung lượng | Nhận xét trực quan |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Ảnh gốc** | $> 65.000$ | `0.00` | $\infty$ | `512.40 KB` | `100.0%` | Đầy đủ sắc thái chuyển màu mượt mà |
| **K-Means** | `8` | `312.45` | `23.18 dB` | `78.20 KB` | `15.3%` | Dung lượng giảm rất mạnh; xuất hiện vệt loang màu (*color banding*) rõ ở vùng chuyển sắc |
| **K-Means** | `16` | `168.90` | `25.85 dB` | `114.65 KB` | `22.4%` | Giữ được bố cục và vật thể chính, vùng chuyển màu dịu vẫn còn bậc thang nhẹ |
| **K-Means** | `32` | `94.12` | `28.39 dB` | `156.30 KB` | `30.5%` | Chất lượng thị giác tốt, hầu hết chi tiết tự nhiên được tái tạo hài hòa |
| **K-Means** | `64` | `51.84` | `30.98 dB` | `204.80 KB` | `40.0%` | Rất khó phân biệt với ảnh gốc bằng mắt thường ở khoảng cách nhìn thông thường |

---

## 🛠️ 8. Quy ước phát triển & Git Commit Convention

Để lịch sử phát triển trên GitHub rõ ràng và dễ theo dõi từng bước cài đặt thuật toán, dự án tuân thủ quy ước commit sau:

* `feat(kmeans):` Cài đặt hoặc cải tiến lõi thuật toán phân cụm K-means trên RGB.
* `feat(sampling):` Bổ sung kỹ thuật giảm mẫu NNI hoặc phương pháp khởi tạo tâm cụm.
* `feat(ui):` Cập nhật giao diện demo trực quan hoặc công cụ vẽ biểu đồ.
* `exp:` Thêm kịch bản thực nghiệm, chạy benchmark qua các mức $K$ và $df$.
* `docs:` Cập nhật `README.md`, ghi chú lý thuyết hoặc tài liệu báo cáo.
* `fix:` Sửa lỗi tính toán công thức, xử lý cụm rỗng hoặc lỗi lưu định dạng ảnh.

**Ví dụ chuỗi commit chuẩn:**
```bash
git commit -m "docs: initialize detailed README and project structure"
git commit -m "feat(sampling): implement nearest neighbor image downsampling"
git commit -m "feat(kmeans): implement vectorized K-means clustering in RGB space"
git commit -m "exp: benchmark K={8,16,32,64} on test images and compare file sizes"
```

---

## 📚 9. Tài liệu tham khảo

1. **Frackiewicz, M., Mandrella, A., & Palus, H. (2019).** *Fast Color Quantization by K-Means Clustering Combined with Image Sampling*. Symmetry, 11(8), 963. https://doi.org/10.3390/sym11080963
2. **MacQueen, J. (1967).** *Some methods for classification and analysis of multivariate observations*. Proceedings of the 5th Berkeley Symposium on Mathematical Statistics and Probability, 281–297.
3. **Wu, X. (1991).** *Efficient statistical computations for optimal color quantization*. In Graphics Gems II (pp. 126–133). Academic Press.
4. **Arthur, D., & Vassilvitskii, S. (2007).** *k-means++: The advantages of careful seeding*. Proceedings of the Eighteenth Annual ACM-SIAM Symposium on Discrete Algorithms, 1027–1035.
5. **Vũ Hữu Tiệp (2018).** *Machine Learning cơ bản* — Chương Phân cụm K-means. https://machinelearningcoban.com
6. **Bài giảng môn Học máy (Machine Learning)** — Khoa Công nghệ Thông tin, Trường Đại học Thủy lợi.

---

## 📄 Giấy phép (License)

Dự án được phát hành phục vụ mục đích học tập và nghiên cứu theo giấy phép **MIT License**.