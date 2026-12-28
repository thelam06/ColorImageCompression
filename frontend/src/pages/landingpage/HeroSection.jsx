export default function HeroSection({ onStart, onNavClick }) {
  return (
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
                onClick={onStart}
              >
                Bắt đầu nén ảnh
              </button>
              <a
                className="btn btn-outline-secondary btn-lg rounded-pill px-4"
                href="#presets"
                onClick={(event) => onNavClick(event, "presets")}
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
  );
}
