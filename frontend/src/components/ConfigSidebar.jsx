export default function ConfigSidebar({
  config,
  onChange,
  onCompress,
  onReset,
  loading,
  hasFile,
  estimatedRange,
  largeImageWarning,
}) {
  const setValue = (name, value) => onChange({ ...config, [name]: value });

  return (
    <aside className="card h-100 border-0 shadow-sm">
      <div className="card-body">
        <h2 className="h5 mb-4">Cấu hình nén</h2>

        <div className="mb-3">
          <label className="form-label" htmlFor="k-value">Số màu K</label>
          <select
            id="k-value"
            className="form-select"
            value={config.K}
            disabled={loading}
            onChange={(event) => setValue("K", Number(event.target.value))}
          >
            {[8, 16, 32, 64].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </div>

        <div className="form-check form-switch mb-2">
          <input
            id="nni-enabled"
            className="form-check-input green-control"
            type="checkbox"
            checked={config.nniEnabled}
            disabled={loading}
            onChange={(event) => setValue("nniEnabled", event.target.checked)}
          />
          <label className="form-check-label" htmlFor="nni-enabled">Giảm mẫu NNI</label>
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="df-value">
            Hệ số df <strong>{config.nniEnabled ? config.df : "1.0"}</strong>
          </label>
          <input
            id="df-value"
            className="form-range green-control"
            type="range"
            min="0.25"
            max="1"
            step="0.25"
            value={config.df}
            disabled={loading || !config.nniEnabled}
            onChange={(event) => setValue("df", Number(event.target.value))}
          />
        </div>

        <div className="form-check form-switch mb-4">
          <input
            id="wu-enabled"
            className="form-check-input green-control"
            type="checkbox"
            checked={config.wuEnabled}
            disabled={loading}
            onChange={(event) => setValue("wuEnabled", event.target.checked)}
          />
          <label className="form-check-label" htmlFor="wu-enabled">Khởi tạo Wu</label>
        </div>

        {estimatedRange && (
          <div className="small text-secondary mb-2" role="status">
            <span className="badge bg-primary-subtle text-primary-emphasis">
              ETA xử lý {estimatedRange.minSeconds}–
              {estimatedRange.maxSeconds} giây
            </span>
          </div>
        )}
        {largeImageWarning && (
          <div className="alert alert-warning small py-2 px-3" role="status">
            Ảnh độ phân giải lớn có thể mất nhiều thời gian.{" "}
            {config.nniEnabled
              ? config.df > 0.25
                ? "Cân nhắc giảm df để giảm thời gian xử lý."
                : "NNI đã bật ở mức df thấp nhất."
              : "Cân nhắc bật NNI để giảm mẫu và thời gian xử lý."}
          </div>
        )}

        <button
          className="btn btn-success w-100 mb-2"
          type="button"
          disabled={loading || !hasFile}
          onClick={onCompress}
        >
          {loading ? "Đang nén..." : "Nén ảnh"}
        </button>
        <button
          className="btn btn-outline-secondary w-100"
          type="button"
          disabled={loading}
          onClick={onReset}
        >
          Đặt lại
        </button>
      </div>
    </aside>
  );
}
