import { useState } from "react";
import { SAMPLE_VARIANTS } from "./data";

export default function SampleShowcase({ onStart }) {
  const [selectedView, setSelectedView] = useState("16");
  const [initMode, setInitMode] = useState("wu_init");

  const currentSample = SAMPLE_VARIANTS[selectedView];
  const sampleSrc =
    selectedView === "original" ? currentSample.src : currentSample.src[initMode];
  const paletteRatio =
    selectedView === "original" ? 100 : Math.round((Number(selectedView) / 64) * 100);

  return (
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
                  selectedView === key ? "btn-success fw-semibold" : "btn-outline-secondary"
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
                    <div className="progress-bar bg-success" style={{ width: `${paletteRatio}%` }} />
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
                  {currentSample.label} · {initMode === "wu_init" ? "Wu Init" : "K-Means++"}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-success w-100 fw-semibold"
                onClick={onStart}
              >
                Thử nén ảnh
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
