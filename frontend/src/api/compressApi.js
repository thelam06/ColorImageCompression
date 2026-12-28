const DEFAULT_BASE_URL = "";
const MAX_CHART_POINTS = 2000;

function normalizePoints(value, dimensions, fieldName, maxLength = MAX_CHART_POINTS) {
  if (!Array.isArray(value) || value.length > maxLength) {
    throw new Error(`Dữ liệu biểu đồ không hợp lệ: ${fieldName}.`);
  }

  return value.map((point) => {
    if (
      !Array.isArray(point) ||
      point.length !== dimensions ||
      point.some((coordinate) => !Number.isFinite(coordinate))
    ) {
      throw new Error(`Dữ liệu biểu đồ không hợp lệ: ${fieldName}.`);
    }
    return point;
  });
}

function normalizeChartData(chartData) {
  if (chartData == null) return null;

  const sampledPoints = normalizePoints(
    chartData.sampled_points,
    3,
    "sampled_points",
  );
  const sampledLabels = chartData.sampled_labels;
  const centroids = normalizePoints(chartData.centroids, 3, "centroids");
  const pcaPoints = normalizePoints(chartData.pca_points, 2, "pca_points");
  const pcaCentroids = normalizePoints(
    chartData.pca_centroids,
    2,
    "pca_centroids",
  );
  const variance = chartData.explained_variance_ratio;

  if (
    !Array.isArray(sampledLabels) ||
    sampledLabels.length !== sampledPoints.length ||
    sampledLabels.some(
      (label) => !Number.isInteger(label) || label < 0 || label >= centroids.length,
    ) ||
    pcaPoints.length !== sampledPoints.length ||
    pcaCentroids.length !== centroids.length ||
    !Array.isArray(variance) ||
    variance.length !== 2 ||
    variance.some((ratio) => !Number.isFinite(ratio))
  ) {
    throw new Error("Dữ liệu biểu đồ không hợp lệ.");
  }

  return {
    sampled_points: sampledPoints,
    sampled_labels: sampledLabels,
    centroids,
    pca_points: pcaPoints,
    pca_centroids: pcaCentroids,
    explained_variance_ratio: variance,
  };
}

function normalizeMetric(value, fieldName) {
  if (value == null) return null;
  if (fieldName === "psnr_db" && value === "INF") return value;
  if (!Number.isFinite(value)) {
    throw new Error(`Chỉ số ${fieldName} không hợp lệ.`);
  }
  return value;
}

export function getApiBaseUrl() {
  const envBaseUrl = import.meta.env?.VITE_API_BASE_URL;
  return (envBaseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
}

export async function compressImage(file, options) {
  if (!file) {
    throw new Error("Vui lòng chọn một ảnh trước khi nén.");
  }

  const formData = new FormData();
  formData.append("image", file);
  formData.append("K", String(options.K));
  formData.append("df", String(options.df));
  formData.append("init_mode", options.init_mode);

  let response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/compress`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error("Không thể kết nối tới dịch vụ nén ảnh.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.detail ||
      payload?.error ||
      `Dịch vụ nén trả về lỗi HTTP ${response.status}.`;
    throw new Error(message);
  }

  if (!payload) {
    throw new Error("Dịch vụ không trả về dữ liệu hợp lệ.");
  }

  return {
    ...payload,
    compressed_url:
      payload.compressed_url ||
      payload.output_url ||
      payload.compressedImageUrl ||
      payload.image_url ||
      null,
    image_fingerprint: payload.image_fingerprint || null,
    chart_data: normalizeChartData(payload.chart_data),
    mse: normalizeMetric(payload.mse, "mse"),
    psnr_db: normalizeMetric(payload.psnr_db, "psnr_db"),
    time_ms: normalizeMetric(payload.time_ms, "time_ms"),
    comp_kb: normalizeMetric(payload.comp_kb, "comp_kb"),
  };
}
