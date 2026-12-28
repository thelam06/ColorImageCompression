import { PIPELINE_STEPS } from "./data";

export default function PipelineSection({ onStart }) {
  return (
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
            <strong className="text-dark">Lưu ý chỉ số:</strong> MSE càng thấp và PSNR càng cao
            càng bám sát ảnh gốc. Với JPEG mã hóa lại, <code>comp_kb</code> có thể không nhỏ hơn{" "}
            <code>orig_kb</code>.
          </p>
          <button
            type="button"
            className="btn btn-success px-4 flex-shrink-0 fw-semibold"
            onClick={onStart}
          >
            Thử nén ảnh
          </button>
        </div>
      </div>
    </section>
  );
}
