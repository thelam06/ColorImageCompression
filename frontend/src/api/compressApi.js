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

function makeRequestError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function parseSseEvent(block) {
  const lines = block.split(/\r?\n/);
  const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
  const data = lines
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trimStart())
    .join("\n");
  if (!event || !data) return null;
  return { event, data: JSON.parse(data) };
}

export async function compressImage(file, options, callbacks = {}) {
  if (!file) {
    throw makeRequestError("api", "Vui lòng chọn một ảnh trước khi nén.");
  }

  const formData = new FormData();
  formData.append("image", file);
  formData.append("K", String(options.K));
  formData.append("df", String(options.df));
  formData.append("init_mode", options.init_mode);

  const timeoutMs = options.timeoutMs ?? 300_000;

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    let responseOffset = 0;
    let eventBuffer = "";
    let responseResult = null;
    let downloadStartLoaded = null;
    let downloadTotalBytes = null;
    let lastLoaded = 0;

    const handleSseEvent = (block, endOffset) => {
      let parsedEvent;
      try {
        parsedEvent = parseSseEvent(block);
      } catch {
        throw makeRequestError(
          "api",
          "Dịch vụ trả về dữ liệu tiến trình không hợp lệ.",
        );
      }
      if (!parsedEvent) return;

      if (parsedEvent.event === "phase") {
        const { phase, total_bytes: totalBytes } = parsedEvent.data;
        if (phase === "download") {
          downloadStartLoaded = new TextEncoder().encode(
            request.responseText.slice(0, endOffset),
          ).length;
          downloadTotalBytes = Number.isFinite(totalBytes) ? totalBytes : null;
        }
        callbacks.onPhase?.({ phase, ...parsedEvent.data });
      } else if (parsedEvent.event === "result") {
        responseResult = parsedEvent.data;
      } else if (parsedEvent.event === "error") {
        throw makeRequestError(
          parsedEvent.data.code || "server",
          parsedEvent.data.message || "Dịch vụ gặp lỗi khi xử lý ảnh.",
        );
      }
    };

    const readEvents = (loadedBytes) => {
      const newText = request.responseText.slice(responseOffset);
      responseOffset = request.responseText.length;
      eventBuffer += newText;
      let separatorIndex = eventBuffer.search(/\r?\n\r?\n/);
      while (separatorIndex !== -1) {
        const separator = eventBuffer.match(/\r?\n\r?\n/)[0];
        const block = eventBuffer.slice(0, separatorIndex);
        const consumedLength = separatorIndex + separator.length;
        const absoluteEndOffset =
          responseOffset - eventBuffer.length + consumedLength;
        eventBuffer = eventBuffer.slice(consumedLength);
        handleSseEvent(block, absoluteEndOffset);
        separatorIndex = eventBuffer.search(/\r?\n\r?\n/);
      }

      if (downloadStartLoaded !== null) {
        callbacks.onDownloadProgress?.({
          loaded: Math.max(0, loadedBytes - downloadStartLoaded),
          total: downloadTotalBytes,
        });
      }
    };

    request.open("POST", `${getApiBaseUrl()}/api/compress`);
    request.timeout = timeoutMs;
    request.responseType = "text";
    request.setRequestHeader("Accept", "text/event-stream");
    request.upload.onprogress = (event) => {
      callbacks.onUploadProgress?.({
        loaded: event.loaded,
        total: event.lengthComputable ? event.total : null,
      });
    };
    request.upload.onload = () => callbacks.onUploadComplete?.();
    request.onprogress = (event) => {
      lastLoaded = event.loaded;
      try {
        readEvents(event.loaded);
      } catch (error) {
        reject(error);
        request.abort();
      }
    };
    request.onload = () => {
      try {
        readEvents(lastLoaded);
        if (request.status < 200 || request.status >= 300) {
          let payload;
          try {
            payload = JSON.parse(request.responseText);
          } catch {
            payload = null;
          }
          throw makeRequestError(
            request.status >= 500 ? "server" : "api",
            payload?.detail ||
              payload?.error ||
              `Dịch vụ nén trả về lỗi HTTP ${request.status}.`,
          );
        }
        if (!responseResult) {
          throw makeRequestError(
            "api",
            "Dịch vụ không trả về dữ liệu nén hợp lệ.",
          );
        }

        resolve({
          ...responseResult,
          compressed_url:
            responseResult.compressed_url ||
            responseResult.output_url ||
            responseResult.compressedImageUrl ||
            responseResult.image_url ||
            null,
          image_fingerprint: responseResult.image_fingerprint || null,
          chart_data: normalizeChartData(responseResult.chart_data),
          mse: normalizeMetric(responseResult.mse, "mse"),
          psnr_db: normalizeMetric(responseResult.psnr_db, "psnr_db"),
          time_ms: normalizeMetric(responseResult.time_ms, "time_ms"),
          comp_kb: normalizeMetric(responseResult.comp_kb, "comp_kb"),
        });
      } catch (error) {
        reject(error);
      }
    };
    request.onerror = () => {
      reject(
        makeRequestError("network", "Không thể kết nối tới dịch vụ nén ảnh."),
      );
    };
    request.ontimeout = () => {
      reject(
        makeRequestError(
          "timeout",
          "Quá thời gian chờ xử lý ảnh. Hãy thử ảnh nhỏ hơn hoặc giảm df.",
        ),
      );
    };
    request.onabort = () => {
      reject(makeRequestError("network", "Yêu cầu nén ảnh đã bị hủy."));
    };
    request.send(formData);
  });
}
