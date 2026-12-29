import ClusterChart from "./ClusterChart";
import MetricsHistoryChart from "./MetricsHistoryChart";

export default function ChartsSection({
  showCharts,
  onToggle,
  clusterChartMode,
  onClusterChartModeChange,
  rgbPlane,
  onRgbPlaneChange,
  metricsChartMode,
  onMetricsChartModeChange,
  chartData,
  history,
  onClearHistory,
  exportMetadata,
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
        {!showCharts && (
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm btn-outline-primary" disabled>
              Lưu biểu đồ 1 (PNG)
            </button>
            <button type="button" className="btn btn-sm btn-outline-primary" disabled>
              Lưu biểu đồ 2 (PNG)
            </button>
          </div>
        )}
      </div>
      {showCharts && (
        <div className="card-body">
          {!chartData && history.length === 0 ? (
            <div className="text-center text-secondary py-5">
              <div role="status">
                Chưa có lần nén nào. Hãy chọn ảnh và bấm <strong>Nén ảnh</strong> để tạo dữ liệu biểu đồ.
              </div>
              <div className="d-flex justify-content-center gap-2 mt-3">
                <button type="button" className="btn btn-sm btn-outline-primary" disabled>
                  Lưu biểu đồ 1 (PNG)
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" disabled>
                  Lưu biểu đồ 2 (PNG)
                </button>
              </div>
            </div>
          ) : (
            <div className="row g-4">
              {chartData && (
                <div className="col-12">
                  <ClusterChart
                    chartData={chartData}
                    exportEnabled={Boolean(showCharts && exportMetadata)}
                    metadata={exportMetadata}
                    mode={clusterChartMode}
                    onModeChange={onClusterChartModeChange}
                    rgbPlane={rgbPlane}
                    onRgbPlaneChange={onRgbPlaneChange}
                  />
                </div>
              )}
              {!chartData && (
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center gap-2">
                    <p className="text-secondary mb-0">Chưa có kết quả nén để xuất biểu đồ tâm cụm.</p>
                    <button type="button" className="btn btn-sm btn-outline-primary" disabled>
                      Lưu biểu đồ 1 (PNG)
                    </button>
                  </div>
                </div>
              )}
              {history.length > 0 && (
                <div className="col-12">
                  <MetricsHistoryChart
                    history={history}
                    onClear={onClearHistory}
                    exportEnabled={showCharts}
                    mode={metricsChartMode}
                    onModeChange={onMetricsChartModeChange}
                    imageName={
                      exportMetadata?.image_name ||
                      history[0]?.image_name ||
                      "image"
                    }
                  />
                </div>
              )}
              {history.length === 0 && (
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center gap-2">
                    <p className="text-secondary mb-0">Lịch sử biểu đồ đã được xóa.</p>
                    <button type="button" className="btn btn-sm btn-outline-primary" disabled>
                      Lưu biểu đồ 2 (PNG)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
