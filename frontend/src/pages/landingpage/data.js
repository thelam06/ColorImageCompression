import sampleOriginal from "../../../../backend/data/Input/Sample_1280px.jpg";
import sampleK8Wu from "../../../../backend/data/output/out_df0.25_wu_init_k8.jpg";
import sampleK8KMeans from "../../../../backend/data/output/out_df0.25_k-means++_k8.jpg";
import sampleK16Wu from "../../../../backend/data/output/out_df0.25_wu_init_k16.jpg";
import sampleK16KMeans from "../../../../backend/data/output/out_df0.25_k-means++_k16.jpg";
import sampleK32Wu from "../../../../backend/data/output/out_df0.25_wu_init_k32.jpg";
import sampleK32KMeans from "../../../../backend/data/output/out_df0.25_k-means++_k32.jpg";
import sampleK64Wu from "../../../../backend/data/output/out_df0.25_wu_init_k64.jpg";
import sampleK64KMeans from "../../../../backend/data/output/out_df0.25_k-means++_k64.jpg";

export const SAMPLE_VARIANTS = {
  original: {
    label: "Ảnh gốc",
    src: sampleOriginal,
    caption: "Ảnh gốc chưa lượng tử hóa màu.",
    note: "Mốc tham chiếu để đối chiếu chất lượng.",
  },
  8: {
    label: "K = 8",
    src: { wu_init: sampleK8Wu, kmeans_pp: sampleK8KMeans },
    caption: "Rút gọn mạnh về 8 cụm màu.",
    note: "Ít màu nhất — hiệu ứng poster hóa rõ hơn.",
  },
  16: {
    label: "K = 16",
    src: { wu_init: sampleK16Wu, kmeans_pp: sampleK16KMeans },
    caption: "Cân bằng giữa sắc độ và tốc độ.",
    note: "Lựa chọn cân bằng cho trải nghiệm minh họa.",
  },
  32: {
    label: "K = 32",
    src: { wu_init: sampleK32Wu, kmeans_pp: sampleK32KMeans },
    caption: "Giữ chuyển sắc khá tự nhiên.",
    note: "Nhiều sắc độ hơn, gần với ảnh gốc hơn.",
  },
  64: {
    label: "K = 64",
    src: { wu_init: sampleK64Wu, kmeans_pp: sampleK64KMeans },
    caption: "Sát ảnh gốc nhất trong các mức K.",
    note: "Giữ lại nhiều sắc độ nhất trong các preset.",
  },
};

export const NAV_ITEMS = [
  { id: "top", label: "Tổng quan", href: "#top" },
  { id: "presets", label: "Ảnh mẫu", href: "#presets" },
  { id: "features", label: "Tính năng", href: "#features" },
  { id: "pipeline", label: "Quy trình", href: "#pipeline" },
];

export const FEATURE_BANDS = [
  {
    id: "band-nni",
    eyebrow: "01 · Giảm mẫu NNI",
    question: "Giảm mẫu có làm mất màu thật của ảnh không?",
    description:
      "Hệ số df ∈ (0, 1] thu nhỏ ảnh trước khi fit bảng màu để giảm tải phân cụm. NNI sao chép điểm ảnh lân cận nên không tạo ra màu mới ngoài tập màu hiện có.",
    points: [
      "Số pixel mẫu xấp xỉ df² lần ảnh gốc (ví dụ df = 0.5 còn ~25%).",
      "Rút ngắn thời gian tìm palette trước khi quay lại ánh xạ đầy đủ.",
    ],
    panelTitle: "Minh họa giảm mẫu",
    panelBadge: "df ∈ (0, 1]",
    accent: "success",
    panelMetrics: [
      { label: "df = 1.0", value: "100% pixel" },
      { label: "df = 0.5", value: "~25% pixel" },
      { label: "df = 0.25", value: "~6.25% pixel" },
    ],
    reverse: false,
  },
  {
    id: "band-wu",
    eyebrow: "02 · Khởi tạo Wu / K-Means++",
    question: "Làm sao tránh kết quả nhảy lung tung sau mỗi lần chạy?",
    description:
      "Wu chia hộp không gian RGB theo độ phân tán để tạo bộ tâm khởi tạo tất định; K-Means++ đóng vai trò phương án đối chứng cân bằng khi bạn tắt Wu.",
    points: [
      "Tăng tính lặp lại cho thử nghiệm và so sánh cấu hình.",
      "Không đưa chế độ ngẫu nhiên (random) lên giao diện người dùng.",
    ],
    panelTitle: "Chiến lược khởi tạo",
    panelBadge: "Tất định",
    accent: "primary",
    panelMetrics: [
      { label: "wu_init", value: "Chia hộp RGB" },
      { label: "k-means++", value: "Đối chứng" },
      { label: "Số cụm", value: "K ∈ {8, 16, 32, 64}" },
    ],
    reverse: true,
  },
  {
    id: "band-mapping",
    eyebrow: "03 · Ánh xạ & Chỉ số",
    question: "Nén bảng màu xong có bị giảm kích thước khung hình không?",
    description:
      "Không. Palette học từ tập mẫu được dùng để ánh xạ toàn bộ điểm ảnh gốc về tâm gần nhất, giữ nguyên W × H và trả kèm MSE, PSNR, dung lượng cùng thời gian.",
    points: [
      "MSE thấp và PSNR cao phản ánh độ bám sát ảnh gốc tốt hơn.",
      "Với JPEG mã hóa lại, dung lượng sau nén có thể không nhỏ hơn gốc.",
    ],
    panelTitle: "Đầu ra đối chiếu",
    panelBadge: "W × H giữ nguyên",
    accent: "secondary",
    panelMetrics: [
      { label: "Chất lượng", value: "MSE · PSNR (dB)" },
      { label: "Dung lượng", value: "orig_kb / comp_kb" },
      { label: "Hiệu năng", value: "time_ms" },
    ],
    reverse: false,
  },
];

export const PIPELINE_STEPS = [
  { step: "01", title: "Tải ảnh", detail: "Kéo thả hoặc chọn file cục bộ." },
  { step: "02", title: "Giảm mẫu NNI", detail: "Rút gọn pixel theo df." },
  { step: "03", title: "Wu & K-Means", detail: "Khởi tạo & gom K màu." },
  { step: "04", title: "Ánh xạ & So sánh", detail: "Đối chiếu ảnh & chỉ số." },
];
