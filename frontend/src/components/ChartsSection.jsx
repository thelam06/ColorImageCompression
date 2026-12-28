import ClusterChart from "./ClusterChart";
import MetricsHistoryChart from "./MetricsHistoryChart";

export default function ChartsSection({
  showCharts,
  onToggle,
  chartData,
  history,
  onClearHistory,
}) {
  return (
    <section className="card border-0 shadow-sm mt-3" aria-label="Biểu đồ phân tích nén ảnh">
      <div className="card-header d-flex justify-content-between align-items-center gap-2">
        <h2 className="h5 mb-0">Phân tích bằng biểu đồ</h2>
        <button
          type="button"
          className={`btn btn-sm ${showCharts ? "btn-outline-primary" : "btn-primary"}`}
          aria-expanded={showCharts}
          onClick={onToggle}
        >
          {showCharts ? "Ẩn biểu đồ" : "Xem biểu đồ"}
        </button>
      </div>
      {showCharts && (
        <div className="card-body">
          {!chartData && history.length === 0 ? (
            <div className="text-center text-secondary py-5" role="status">
              Chưa có lần nén nào. Hãy chọn ảnh và bấm <strong>Nén ảnh</strong> để tạo dữ liệu biểu đồ.
            </div>
          ) : (
            <div className="row g-4">
              {chartData && (
                <div className="col-12">
                  <ClusterChart chartData={chartData} />
                </div>
              )}
              {history.length > 0 && (
                <div className="col-12">
                  <MetricsHistoryChart
                    history={history}
                    onClear={onClearHistory}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
