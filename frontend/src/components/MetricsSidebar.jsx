export default function MetricsSidebar({ result, config }) {
  const rows = [
    ["MSE", result ? result.mse : "—"],
    ["PSNR", result?.psnr_db ? `${result.psnr_db} dB` : "—"],
    ["Ảnh gốc", result?.orig_kb ? `${result.orig_kb} KB` : "—"],
    ["Ảnh nén", result?.comp_kb ? `${result.comp_kb} KB` : "—"],
    ["Thời gian", result?.time_ms ? `${result.time_ms} ms` : "—"],
  ];

  const initMode = config.wuEnabled ? "wu_init" : "k-means++";
  const df = config.nniEnabled ? config.df : 1.0;

  return (
    <aside className="card h-100 border-0 shadow-sm">
      <div className="card-body">
        <h2 className="h5 mb-3">Chỉ số đánh giá</h2>
        {rows.map(([label, value]) => (
          <div className="metric-row d-flex justify-content-between" key={label}>
            <span className="text-secondary">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}

        <hr />
        <h3 className="h6">Cấu hình áp dụng</h3>
        <dl className="small mb-0">
          <div className="d-flex justify-content-between">
            <dt className="fw-normal text-secondary">K</dt>
            <dd>{config.K}</dd>
          </div>
          <div className="d-flex justify-content-between">
            <dt className="fw-normal text-secondary">df</dt>
            <dd>{df}</dd>
          </div>
          <div className="d-flex justify-content-between">
            <dt className="fw-normal text-secondary">Khởi tạo</dt>
            <dd>{initMode}</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
