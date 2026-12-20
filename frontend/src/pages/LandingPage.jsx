import { useEffect, useRef, useState } from "react";
import sampleOriginal from "../../../backend/data/Input/Sample_1280px.jpg";
import sampleK8Wu from "../../../backend/data/output/out_df0.25_wu_init_k8.jpg";
import sampleK8KMeans from "../../../backend/data/output/out_df0.25_k-means++_k8.jpg";
import sampleK16Wu from "../../../backend/data/output/out_df0.25_wu_init_k16.jpg";
import sampleK16KMeans from "../../../backend/data/output/out_df0.25_k-means++_k16.jpg";
import sampleK32Wu from "../../../backend/data/output/out_df0.25_wu_init_k32.jpg";
import sampleK32KMeans from "../../../backend/data/output/out_df0.25_k-means++_k32.jpg";
import sampleK64Wu from "../../../backend/data/output/out_df0.25_wu_init_k64.jpg";
import sampleK64KMeans from "../../../backend/data/output/out_df0.25_k-means++_k64.jpg";

const SAMPLE_VARIANTS = {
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

const NAV_ITEMS = [
  { id: "top", label: "Tổng quan", href: "#top" },
  { id: "presets", label: "Ảnh mẫu", href: "#presets" },
  { id: "features", label: "Tính năng", href: "#features" },
  { id: "pipeline", label: "Quy trình", href: "#pipeline" },
];

const FEATURE_BANDS = [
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

const PIPELINE_STEPS = [
  { step: "01", title: "Tải ảnh", detail: "Kéo thả hoặc chọn file cục bộ." },
  { step: "02", title: "Giảm mẫu NNI", detail: "Rút gọn pixel theo df." },
  { step: "03", title: "Wu & K-Means", detail: "Khởi tạo & gom K màu." },
  { step: "04", title: "Ánh xạ & So sánh", detail: "Đối chiếu ảnh & chỉ số." },
];

export default function LandingPage({ onStart }) {
  const [selectedView, setSelectedView] = useState("16");
  const [initMode, setInitMode] = useState("wu_init");
  const [startMessage, setStartMessage] = useState("");
  const [visibleBands, setVisibleBands] = useState({ 0: true, 1: true, 2: true });
  const bandRefs = useRef([]);

  const currentSample = SAMPLE_VARIANTS[selectedView];
  const sampleSrc =
    selectedView === "original" ? currentSample.src : currentSample.src[initMode];
  const paletteRatio =
    selectedView === "original" ? 100 : Math.round((Number(selectedView) / 64) * 100);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!("IntersectionObserver" in window)) return undefined;

    let bandObserver;
    if (!prefersReduced) {
      bandObserver = new IntersectionObserver(
        (entries) => {
          setVisibleBands((prev) => {
            const next = { ...prev };
            for (const entry of entries) {
              const idx = Number(entry.target.getAttribute("data-band-index"));
              if (!Number.isNaN(idx) && entry.isIntersecting) {
                next[idx] = true;
              }
            }
            return next;
          });
        },
        { threshold: 0.2 }
      );
      bandRefs.current.forEach((el) => {
        if (el) bandObserver.observe(el);
      });
    }

    return () => {
      if (bandObserver) bandObserver.disconnect();
    };
  }, []);

  const handleStart = () => {
    if (typeof onStart === "function") {
      onStart();
    } else {
      setStartMessage("Hãy truyền prop onStart để mở khu vực Playground.");
    }
  };

  const handleNavClick = (event, id) => {
    if (id === "top") {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div id="top" className="d-flex flex-column min-vh-100 bg-body-tertiary">
      {startMessage && (
        <div className="container pt-3">
          <div className="alert alert-secondary alert-dismissible fade show mb-0" role="alert">
            {startMessage}
            <button
              type="button"
              className="btn-close"
              aria-label="Đóng thông báo"
              onClick={() => setStartMessage("")}
            />
          </div>
        </div>
      )}

      <header className="bg-white border-bottom">
        <div className="container py-5">
          <div className="row justify-content-center text-center py-lg-3">
            <div className="col-lg-8">
              <div className="d-flex justify-content-center flex-wrap gap-2 mb-3">
                <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle px-3 py-2">
                  MIT Open Source
                </span>
                <span className="badge rounded-pill bg-light text-secondary border px-3 py-2">
                  Không cần tài khoản
                </span>
                <span className="badge rounded-pill bg-light text-dark border px-3 py-2">
                  Chạy cục bộ
                </span>
              </div>

              <h1 className="display-5 fw-bold text-dark mb-3">
                Nén ảnh màu bằng K-Means RGB
              </h1>

              <p className="lead text-secondary mb-4">
                Giảm số màu bằng phân cụm K-Means trên ảnh đã giảm mẫu NNI, kết hợp khởi tạo
                tâm tất định theo Wu để so sánh chất lượng và tốc độ rõ ràng
              </p>

              <div className="d-flex justify-content-center flex-wrap gap-3 mb-4">
                <button
                  type="button"
                  className="btn btn-success btn-lg rounded-pill px-4 fw-semibold"
                  onClick={handleStart}
                >
                  Bắt đầu nén ảnh
                </button>
                <a
                  className="btn btn-outline-secondary btn-lg rounded-pill px-4"
                  href="#presets"
                  onClick={(e) => handleNavClick(e, "presets")}
                >
                  So sánh ảnh mẫu
                </a>
              </div>

              <div className="row g-3 pt-2 text-start justify-content-center">
                <div className="col-sm-4">
                  <div className="border-start border-success border-3 ps-3">
                    <div className="h4 fw-bold text-dark mb-0">4 mức K</div>
                    <div className="small text-secondary">8 · 16 · 32 · 64</div>
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="border-start border-secondary border-3 ps-3">
                    <div className="h4 fw-bold text-dark mb-0">2 khởi tạo</div>
                    <div className="small text-secondary">Wu &amp; K-Means++</div>
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="border-start border-dark border-3 ps-3">
                    <div className="h4 fw-bold text-dark mb-0">W × H</div>
                    <div className="small text-secondary">Giữ khung hình</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow-1">
        <section id="presets" className="container py-5">
          <div className="row align-items-end mb-4 g-3">
            <div className="col-lg-8">
              <span className="badge text-bg-light border text-dark mb-2">Ảnh mẫu tương tác</span>
              <h2 className="h3 fw-bold mb-1">Bấm để đối chiếu mức K và khởi tạo</h2>
              <p className="text-secondary small mb-0">
                Chuyển giữa ảnh gốc và các mức K để quan sát độ chuyển sắc trước khi tải ảnh lên.
              </p>
            </div>
          </div>

          <div className="card border shadow-sm bg-white rounded-4 overflow-hidden">
            <div className="card-header bg-white border-bottom p-3 d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
              <div className="btn-group flex-wrap" role="group" aria-label="Chọn mức ảnh mẫu">
                {Object.entries(SAMPLE_VARIANTS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={selectedView === key}
                    className={`btn btn-sm px-3 ${
                      selectedView === key
                        ? "btn-success fw-semibold"
                        : "btn-outline-secondary"
                    }`}
                    onClick={() => setSelectedView(key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="btn-group" role="group" aria-label="Chọn chiến lược khởi tạo">
                <button
                  type="button"
                  aria-pressed={initMode === "wu_init"}
                  className={`btn btn-sm px-3 ${
                    initMode === "wu_init" ? "btn-dark fw-semibold" : "btn-outline-secondary"
                  }`}
                  onClick={() => setInitMode("wu_init")}
                >
                  Wu Init
                </button>
                <button
                  type="button"
                  aria-pressed={initMode === "kmeans_pp"}
                  className={`btn btn-sm px-3 ${
                    initMode === "kmeans_pp" ? "btn-dark fw-semibold" : "btn-outline-secondary"
                  }`}
                  onClick={() => setInitMode("kmeans_pp")}
                >
                  K-Means++
                </button>
              </div>
            </div>

            <div className="card-body p-3 p-lg-4">
              <div className="row g-4 align-items-center">
                <div className="col-lg-8">
                  <div className="card border rounded-3 overflow-hidden bg-body-tertiary">
                    <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center py-2 px-3">
                      <span className="fw-semibold text-dark small">Ảnh mẫu hiện tại</span>
                      <span className="badge text-bg-light border text-dark">
                        {initMode === "wu_init" ? "Wu Init" : "K-Means++"}
                      </span>
                    </div>
                    <div className="ratio ratio-16x9 bg-white">
                      <img
                        src={sampleSrc}
                        alt={`Xem trước ${currentSample.label}`}
                        className="w-100 h-100 object-fit-cover"
                      />
                    </div>
                    <div className="card-footer bg-white border-top px-3 py-3">
                      <div className="d-flex justify-content-between align-items-center small mb-1">
                        <span className="fw-semibold text-dark">{currentSample.label}</span>
                        <span className="text-secondary">
                          {selectedView === "original" ? "Mốc gốc" : `${paletteRatio}% của K = 64`}
                        </span>
                      </div>
                      <div
                        className="progress"
                        role="progressbar"
                        aria-label="Mức K tương đối"
                        aria-valuenow={paletteRatio}
                        aria-valuemin="0"
                        aria-valuemax="100"
                        style={{ height: 6 }}
                      >
                        <div
                          className="progress-bar bg-success"
                          style={{ width: `${paletteRatio}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-lg-4">
                  <span className="badge text-bg-light border text-dark mb-2">
                    {currentSample.label}
                  </span>
                  <h3 className="h5 fw-bold text-dark">{currentSample.caption}</h3>
                  <p className="small text-secondary">{currentSample.note}</p>
                  <div className="border rounded-3 p-3 bg-body-tertiary mb-3 small">
                    <div className="text-secondary mb-1">Cấu hình đang xem</div>
                    <div className="fw-semibold text-dark">
                      {currentSample.label} ·{" "}
                      {initMode === "wu_init" ? "Wu Init" : "K-Means++"}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-success w-100 fw-semibold"
                    onClick={handleStart}
                  >
                    Thử nén ảnh
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="bg-white border-top border-bottom">
          {FEATURE_BANDS.map((band, idx) => {
            const isVisible = Boolean(visibleBands[idx]);
            const borderAccent =
              band.accent === "success"
                ? "border-success"
                : band.accent === "primary"
                  ? "border-primary"
                  : "border-secondary";

            return (
              <div
                key={band.id}
                id={band.id}
                data-band-index={idx}
                ref={(el) => {
                  bandRefs.current[idx] = el;
                }}
                className={`container py-5 ${idx > 0 ? "border-top" : ""} ${
                  isVisible ? "opacity-100" : "opacity-75"
                }`}
              >
                <div className="row align-items-center g-4 g-lg-5 py-lg-2">
                  <div className={`col-lg-6 ${band.reverse ? "order-lg-2" : "order-lg-1"}`}>
                    <span className="badge text-bg-light border text-dark mb-2">
                      {band.eyebrow}
                    </span>
                    <h2 className="h3 fw-bold mb-3">{band.question}</h2>
                    <p className="text-secondary mb-3">{band.description}</p>
                    <ul className="list-unstyled small text-secondary mb-0">
                      {band.points.map((pt) => (
                        <li className="mb-2" key={pt}>
                          <span className="text-success fw-semibold me-2">·</span>
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className={`col-lg-6 ${band.reverse ? "order-lg-1" : "order-lg-2"}`}>
                    <div
                      className={`card border border-start border-3 ${borderAccent} bg-body-tertiary shadow-sm rounded-3`}
                    >
                      <div className="card-body p-4">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <h3 className="h6 fw-bold mb-0">{band.panelTitle}</h3>
                          <span className="badge bg-white border text-dark">
                            {band.panelBadge}
                          </span>
                        </div>
                        <div className="d-flex flex-column gap-2 small">
                          {band.panelMetrics.map((m) => (
                            <div
                              key={m.label}
                              className="d-flex justify-content-between align-items-center bg-white border rounded px-3 py-2"
                            >
                              <span className="text-secondary">{m.label}</span>
                              <span className="fw-semibold text-dark">{m.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <section id="pipeline" className="container py-5">
          <div className="mb-4">
            <span className="badge text-bg-light border text-dark mb-2">Luồng xử lý</span>
            <h2 className="h4 fw-bold mb-1">4 bước từ ảnh gốc đến đối chiếu</h2>
          </div>

          <div className="row g-3 mb-4">
            {PIPELINE_STEPS.map((item) => (
              <div className="col-sm-6 col-lg-3" key={item.step}>
                <div className="card h-100 border shadow-sm bg-white rounded-3">
                  <div className="card-body">
                    <span className="badge text-bg-light border text-dark mb-2">
                      Bước {item.step}
                    </span>
                    <h3 className="h6 fw-bold">{item.title}</h3>
                    <p className="small text-secondary mb-0">{item.detail}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card border shadow-sm bg-white rounded-3">
            <div className="card-body p-4 d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
              <p className="small text-secondary mb-0">
                <strong className="text-dark">Lưu ý chỉ số:</strong> MSE càng thấp và PSNR càng
                cao càng bám sát ảnh gốc. Với JPEG mã hóa lại, <code>comp_kb</code> có thể không
                nhỏ hơn <code>orig_kb</code>.
              </p>
              <button
                type="button"
                className="btn btn-success px-4 flex-shrink-0 fw-semibold"
                onClick={handleStart}
              >
                Thử nén ảnh
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-body-secondary text-dark border-top py-4 mt-auto">
        <div className="container">
          <div className="row g-4 small">
            <div className="col-md-5">
              <p className="fw-bold text-dark mb-1">Nén ảnh màu bằng K-Means RGB</p>
              <p className="text-secondary mb-0">
                Lượng tử hóa màu nhanh tham khảo Frackiewicz, Mandrella &amp; Palus (2019),{" "}
                <em>Symmetry</em>.
              </p>
            </div>
            <div className="col-md-3">
              <h2 className="h6 fw-bold text-dark">Điều hướng</h2>
              <ul className="list-unstyled mb-0">
                {NAV_ITEMS.map((item) => (
                  <li className="mb-1" key={item.id}>
                    <a
                      className="link-dark text-decoration-none"
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item.id)}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-md-4">
              <h2 className="h6 fw-bold text-dark">Giấy phép &amp; Tài liệu</h2>
              <p className="text-secondary mb-1">
                Phát hành theo <strong className="text-dark">MIT License</strong>.
              </p>
            </div>
          </div>

          <hr className="border-secondary-subtle my-3" />

          <div className="d-flex flex-column flex-sm-row justify-content-between small text-secondary gap-2">
            <span>© 2026 · MIT License</span>
            <span>Chạy cục bộ, không lưu trữ dữ liệu ảnh người dùng.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}