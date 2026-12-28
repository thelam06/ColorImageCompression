import { useState } from "react";
import Rgb3DPlot from "./Rgb3DPlot";
import VoronoiPlot from "./VoronoiPlot";

const WIDTH = 760;
const HEIGHT = 320;
const PADDING = 42;
const RGB_PLANES = {
  "R–G": [0, 1],
  "R–B": [0, 2],
  "G–B": [1, 2],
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

export default function ClusterChart({ chartData }) {
  const [mode, setMode] = useState("pca");
  const [planeName, setPlaneName] = useState("R–G");
  const plane = RGB_PLANES[planeName];
  const isRgb = mode === "rgb";
  const points = isRgb
    ? chartData.sampled_points.map((point) => projectRgb(point, plane))
    : chartData.pca_points;
  const centers = isRgb
    ? chartData.centroids.map((point) => projectRgb(point, plane))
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

  return (
    <section aria-labelledby="cluster-chart-title">
      <h3 id="cluster-chart-title" className="h5">Tâm cụm K-Means</h3>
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
            onClick={() => setMode(value)}
          >
            {label}
          </button>
        ))}
        {mode === "rgb" &&
          Object.keys(RGB_PLANES).map((name) => (
            <button
              type="button"
              className={`btn btn-sm ${planeName === name ? "btn-secondary" : "btn-outline-secondary"}`}
              aria-pressed={planeName === name}
              key={name}
              onClick={() => setPlaneName(name)}
            >
              {name}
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
    </section>
  );
}
