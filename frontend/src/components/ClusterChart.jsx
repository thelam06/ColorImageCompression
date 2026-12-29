import { useRef, useState } from "react";
import Rgb3DPlot from "./Rgb3DPlot";
import VoronoiPlot from "./VoronoiPlot";
import { buildReportFilename, exportSvgAsPng } from "../utils/exportReportAssets";

const WIDTH = 760;
const HEIGHT = 320;
const PADDING = 42;
const RGB_PLANES = {
  rg: { label: "R–G", axes: [0, 1] },
  rb: { label: "R–B", axes: [0, 2] },
  gb: { label: "G–B", axes: [1, 2] },
};

function rgbColor(rgb) {
  return `rgb(${rgb.map((value) => Math.round(value)).join(",")})`;
}

function projectRgb(point, plane) {
  return [point[plane[0]], point[plane[1]]];
}

function getDomain(values) {
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const padding = (maximum - minimum) * 0.06 || 1;
  return [minimum - padding, maximum + padding];
}

function metricText(value) {
  if (value == null) return "—";
  return value === "INF" ? "∞" : String(value);
}

export default function ClusterChart({
  chartData,
  exportEnabled,
  metadata,
  mode,
  onModeChange,
  rgbPlane,
  onRgbPlaneChange,
}) {
  const [exportError, setExportError] = useState("");
  const sectionRef = useRef(null);
  const plane = RGB_PLANES[rgbPlane];
  const planeName = plane.label;
  const isRgb = mode === "rgb";
  const points = isRgb
    ? chartData.sampled_points.map((point) => projectRgb(point, plane.axes))
    : chartData.pca_points;
  const centers = isRgb
    ? chartData.centroids.map((point) => projectRgb(point, plane.axes))
    : chartData.pca_centroids;
  const allPoints = [...points, ...centers];
  const [minimumX, maximumX] = getDomain(allPoints.map(([x]) => x));
  const [minimumY, maximumY] = getDomain(allPoints.map(([, y]) => y));
  const scaleX = (value) =>
    PADDING + ((value - minimumX) / (maximumX - minimumX)) * (WIDTH - PADDING * 2);
  const scaleY = (value) =>
    HEIGHT - PADDING - ((value - minimumY) / (maximumY - minimumY)) * (HEIGHT - PADDING * 2);
  const pointCoordinates = (point) => [
    scaleX(point[0]),
    scaleY(point[1]),
  ];
  const projectedCenters = centers.map((center) => pointCoordinates(center));
  const modeName =
    mode === "rgb"
      ? `RGB_2D_${planeName}`
      : mode === "rgb3d"
        ? "RGB_3D"
        : mode === "voronoi"
          ? "Voronoi_PCA_2D"
          : "PCA_2D";

  const saveChart = async () => {
    setExportError("");
    const svg = sectionRef.current?.querySelector('svg[role="img"]');
    const filename = buildReportFilename({
      imageName: metadata.image_name,
      K: metadata.K,
      df: metadata.df,
      initMode: metadata.init_mode,
      artifact: `chart1_${modeName}`,
      extension: "png",
      runId: metadata.run_id,
    });

    try {
      await exportSvgAsPng(
        svg,
        filename,
        [
          `${metadata.image_name} | K=${metadata.K}, df=${metadata.df}, init=${metadata.init_mode}`,
          `${modeName.replaceAll("_", " ")} | MSE=${metricText(metadata.mse)} | PSNR=${metricText(metadata.psnr_db)} dB | time=${metricText(metadata.time_ms)} ms`,
          metadata.image_fingerprint
            ? `Fingerprint: ${metadata.image_fingerprint}`
            : "",
        ],
      );
    } catch (error) {
      setExportError(error.message || "Không thể xuất biểu đồ 1.");
    }
  };

  return (
    <section aria-labelledby="cluster-chart-title" ref={sectionRef}>
      <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
        <h3 id="cluster-chart-title" className="h5 mb-0">Tâm cụm K-Means</h3>
        <button
          type="button"
          className="btn btn-sm btn-outline-primary"
          disabled={!exportEnabled}
          onClick={saveChart}
        >
          Lưu biểu đồ 1 (PNG)
        </button>
      </div>
      <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Chế độ biểu đồ tâm cụm">
        {[
          ["pca", "PCA 2D"],
          ["voronoi", "Voronoi"],
          ["rgb", "RGB 2D"],
          ["rgb3d", "3D RGB"],
        ].map(([value, label]) => (
          <button
            type="button"
            className={`btn btn-sm ${mode === value ? "btn-primary" : "btn-outline-primary"}`}
            aria-pressed={mode === value}
            key={value}
            onClick={() => onModeChange(value)}
          >
            {label}
          </button>
        ))}
        {mode === "rgb" &&
          Object.entries(RGB_PLANES).map(([key, planeOption]) => (
            <button
              type="button"
              className={`btn btn-sm ${rgbPlane === key ? "btn-secondary" : "btn-outline-secondary"}`}
              aria-pressed={rgbPlane === key}
              key={key}
              onClick={() => onRgbPlaneChange(key)}
            >
              {planeOption.label}
            </button>
          ))}
      </div>
      {mode === "rgb3d" ? (
        <Rgb3DPlot chartData={chartData} />
      ) : (
        <>
          <div className="w-100 overflow-auto">
            <svg
              className="w-100"
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              role="img"
              aria-label={
                mode === "voronoi"
                  ? "Voronoi phân bố pixel trên PCA 2D"
                  : mode === "pca"
                    ? "Phân bố pixel theo PCA 2D"
                    : `Phân bố pixel theo mặt phẳng ${planeName}`
              }
            >
              {mode === "voronoi" && (
                <VoronoiPlot chartData={chartData} centers={projectedCenters} />
              )}
              <line
                x1={PADDING}
                y1={HEIGHT - PADDING}
                x2={WIDTH - PADDING}
                y2={HEIGHT - PADDING}
                stroke="#94a3b8"
              />
              <line
                x1={PADDING}
                y1={PADDING}
                x2={PADDING}
                y2={HEIGHT - PADDING}
                stroke="#94a3b8"
              />
              {points.map((point, index) => {
                const [cx, cy] = pointCoordinates(point);
                const pointColor = rgbColor(chartData.sampled_points[index]);
                return (
                  <circle
                    key={`point-${index}`}
                    cx={cx}
                    cy={cy}
                    r="2.7"
                    fill={pointColor}
                    fillOpacity="0.68"
                  >
                    <title>
                      {`RGB ${chartData.sampled_points[index].join(", ")} · cụm ${chartData.sampled_labels[index] + 1}`}
                    </title>
                  </circle>
                );
              })}
              {centers.map((center, index) => {
                const [cx, cy] = pointCoordinates(center);
                return (
                  <g key={`centroid-${index}`}>
                    <circle cx={cx} cy={cy} r="9" fill="#fff" stroke="#111827" strokeWidth="4" />
                    <circle cx={cx} cy={cy} r="6" fill={rgbColor(chartData.centroids[index])} stroke="#fff" strokeWidth="2" />
                    <title>{`Tâm ${index + 1}: RGB ${chartData.centroids[index].map(Math.round).join(", ")}`}</title>
                  </g>
                );
              })}
              <text x={WIDTH / 2} y={HEIGHT - 8} textAnchor="middle" fill="#475569">
                {isRgb ? planeName[0] : "Thành phần chính 1"}
              </text>
              <text
                x="14"
                y={HEIGHT / 2}
                textAnchor="middle"
                transform={`rotate(-90 14 ${HEIGHT / 2})`}
                fill="#475569"
              >
                {isRgb ? planeName[2] : "Thành phần chính 2"}
              </text>
            </svg>
          </div>
          <p className="small text-secondary mb-0">
            {mode === "voronoi" ? (
              <>
                Vùng phân chia là Voronoi trên phép chiếu PCA 2D; đây là minh họa, không phải ranh giới phân cụm RGB 3D.
                {chartData.centroids.length > 16 && (
                  <strong className="d-block text-warning-emphasis" role="status">
                    K={chartData.centroids.length}: vùng đã làm mờ để giảm chồng lấn.
                  </strong>
                )}
              </>
            ) : mode === "pca" ? (
              `PCA giải thích ${(chartData.explained_variance_ratio.reduce((sum, ratio) => sum + ratio, 0) * 100).toFixed(1)}% phương sai.`
            ) : (
              "Điểm mẫu được tô theo màu RGB gốc; vòng tròn viền là tâm cụm."
            )}
          </p>
        </>
      )}
      {exportError && (
        <div className="alert alert-danger mt-2 mb-0" role="alert">
          {exportError}
        </div>
      )}
    </section>
  );
}
