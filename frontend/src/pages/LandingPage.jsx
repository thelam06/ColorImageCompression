export default function LandingPage({ onStart }) {
  return (
    <main className="landing-page">
      <section className="hero-section text-white text-center d-flex align-items-center">
        <div className="container py-5">
          <span className="badge text-bg-light mb-3">Học máy • Xử lý ảnh</span>
          <h1 className="display-4 fw-bold mb-3">Nén ảnh màu bằng K-Means RGB</h1>
          <p className="lead mx-auto hero-copy mb-4">
            Giảm số màu của ảnh bằng phân cụm K-Means, tăng tốc với mẫu NNI
            và khởi tạo tâm ổn định theo phương pháp Wu.
          </p>
          <button className="btn btn-light btn-lg px-4" type="button" onClick={onStart}>
            Thử nén ảnh
          </button>
        </div>
      </section>

      <section className="container py-5">
        <div className="row g-4">
          <div className="col-md-4">
            <article className="card h-100 border-0 shadow-sm">
              <div className="card-body">
                <h2 className="h5">Giảm mẫu NNI</h2>
                <p className="text-secondary mb-0">
                  Hệ số <code>df</code> trong khoảng (0, 1] thu nhỏ ảnh để tìm
                  bảng màu nhanh hơn mà không tạo màu mới.
                </p>
              </div>
            </article>
          </div>
          <div className="col-md-4">
            <article className="card h-100 border-0 shadow-sm">
              <div className="card-body">
                <h2 className="h5">Khởi tạo Wu / K-Means++</h2>
                <p className="text-secondary mb-0">
                  Wu chia hộp không gian màu theo độ phân tán; K-Means++ ưu tiên
                  các điểm xa nhau để khởi tạo cân bằng.
                </p>
              </div>
            </article>
          </div>
          <div className="col-md-4">
            <article className="card h-100 border-0 shadow-sm">
              <div className="card-body">
                <h2 className="h5">Đánh giá định lượng</h2>
                <p className="text-secondary mb-0">
                  So sánh MSE, PSNR, dung lượng ảnh gốc/nén và thời gian xử lý
                  cho từng cấu hình.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </main>
  );
}
