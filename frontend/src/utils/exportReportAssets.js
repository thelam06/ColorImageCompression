const MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/bmp": "bmp",
};
let exportSequence = 0;

function safeSegment(value, fallback = "asset") {
  const cleaned = String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "");
  return cleaned || fallback;
}

function getTimestampToken(timestamp = Date.now()) {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  return date.toISOString().replace(/[-:.TZ]/g, "");
}

export function buildReportFilename({
  imageName,
  K,
  df,
  initMode,
  artifact,
  extension,
  runId,
  timestamp,
}) {
  exportSequence += 1;
  const basename = String(imageName || "image").replace(/\.[^.]+$/, "");
  const initLabel = initMode === "wu_init" ? "wu" : "kmeanspp";
  const normalizedExtension = safeSegment(extension, "png").replace(/^\./, "");
  const parts = [
    safeSegment(basename, "image"),
    `K${safeSegment(K, "unknown")}`,
    `df${safeSegment(df, "unknown")}`,
    initLabel,
    safeSegment(artifact, "export"),
    runId == null ? null : `run${safeSegment(runId)}`,
    getTimestampToken(timestamp),
    `asset${exportSequence}`,
  ].filter(Boolean);

  return `${parts.join("_")}.${normalizedExtension}`;
}

export function getImageExtension(imageUrl, fallbackName = "") {
  const mimeType = /^data:([^;,]+)/i.exec(imageUrl || "")?.[1]?.toLowerCase();
  const extension = MIME_EXTENSIONS[mimeType];
  if (extension) return extension;

  const urlExtension = /\/[^/?#]+\.([a-z0-9]+)(?:[?#]|$)/i.exec(
    imageUrl || "",
  )?.[1];
  if (urlExtension) return urlExtension.toLowerCase();

  const fallbackExtension = /\.([a-z0-9]+)$/i.exec(fallbackName)?.[1];
  return fallbackExtension ? fallbackExtension.toLowerCase() : "png";
}

export function downloadBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);

  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  }
}

export async function downloadImage(imageUrl, filename) {
  const dataUrl = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/i.exec(imageUrl || "");
  if (dataUrl) {
    const mimeType = dataUrl[1] || "application/octet-stream";
    const binary = dataUrl[2]
      ? atob(dataUrl[3])
      : decodeURIComponent(dataUrl[3]);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    downloadBlob(new Blob([bytes], { type: mimeType }), filename);
    return;
  }

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Không thể tải ảnh nén (HTTP ${response.status}).`);
  }
  const blob = await response.blob();
  downloadBlob(blob, filename);
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Không thể đọc biểu đồ SVG để xuất PNG."));
    image.src = source;
  });
}

function canvasToPng(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== "function") {
      reject(new Error("Trình duyệt không hỗ trợ xuất PNG từ canvas."));
      return;
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Không thể tạo ảnh PNG từ biểu đồ."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

function wrapCaption(line, maxLength = 96) {
  const words = String(line).split(/\s+/);
  const wrapped = [];
  let current = "";
  words.forEach((word) => {
    if (current && `${current} ${word}`.length > maxLength) {
      wrapped.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  });
  if (current) wrapped.push(current);
  return wrapped;
}

export async function exportSvgAsPng(svgElement, filename, captionLines = []) {
  if (!svgElement) {
    throw new Error("Không tìm thấy biểu đồ để xuất.");
  }

  const viewBox = svgElement.getAttribute("viewBox")
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (
    !viewBox ||
    viewBox.length !== 4 ||
    viewBox.some((value) => !Number.isFinite(value)) ||
    viewBox[2] <= 0 ||
    viewBox[3] <= 0
  ) {
    throw new Error("Biểu đồ không có kích thước hợp lệ để xuất.");
  }

  const [, , width, chartHeight] = viewBox;
  const captions = captionLines.filter(Boolean).flatMap(wrapCaption);
  const captionHeight = captions.length ? 28 + captions.length * 20 : 0;
  const exportHeight = chartHeight + captionHeight;
  const clone = svgElement.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width * 2));
  clone.setAttribute("height", String(exportHeight * 2));
  clone.setAttribute("viewBox", `0 0 ${width} ${exportHeight}`);

  const background = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "rect",
  );
  background.setAttribute("width", String(width));
  background.setAttribute("height", String(exportHeight));
  background.setAttribute("fill", "#ffffff");
  clone.insertBefore(background, clone.firstChild);

  if (captions.length) {
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", "24");
    text.setAttribute("y", String(chartHeight + 28));
    text.setAttribute("fill", "#111827");
    text.setAttribute("font-family", "Arial, sans-serif");
    text.setAttribute("font-size", "14");
    captions.forEach((caption, index) => {
      const line = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "tspan",
      );
      line.setAttribute("x", "24");
      if (index > 0) line.setAttribute("dy", "20");
      line.textContent = caption;
      text.appendChild(line);
    });
    clone.appendChild(text);
  }

  const svgBlob = new Blob(
    [new XMLSerializer().serializeToString(clone)],
    { type: "image/svg+xml;charset=utf-8" },
  );
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const image = await loadImage(objectUrl);
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = exportHeight * scale;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Không thể tạo canvas để xuất biểu đồ.");
    }
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await canvasToPng(canvas);
    downloadBlob(png, filename);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function csvCell(value) {
  const text = value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportHistoryCsv(history, filename) {
  const columns = [
    "image_name",
    "image_fingerprint",
    "run_id",
    "K",
    "df",
    "init_mode",
    "mse",
    "psnr_db",
    "time_ms",
    "comp_kb",
  ];
  const rows = history.map((record) =>
    columns.map((column) => csvCell(record[column])).join(","),
  );
  const contents = `\uFEFF${[columns.join(","), ...rows].join("\r\n")}`;
  downloadBlob(new Blob([contents], { type: "text/csv;charset=utf-8" }), filename);
}
