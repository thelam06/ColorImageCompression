import { useRef, useState } from "react";
import {
  buildReportFilename,
  exportHistoryCsv,
  exportSvgAsPng,
} from "../utils/exportReportAssets";

const HEIGHT = 320;
const TOP = 28;
const BOTTOM = 72;
const LEFT = 58;
const RIGHT = 24;
const MODES = {
  mse: { label: "MSE", axis: "MSE" },
  psnr: { label: "PSNR (dB)", axis: "PSNR (dB)" },
  time: { label: "Thời gian chạy (ms)", axis: "Thời gian (ms)" },
};

function configLabel(record) {
  const initLabel = record.init_mode === "wu_init" ? "wu" : "k-means++";
  return `K=${record.K}, df=${record.df}, ${initLabel}`;
}

function displayMetric(value, mode) {
  if (mode === "psnr" && value === "INF") return "∞";
  return mode === "time" ? `${value} ms` : Number(value).toFixed(2);
}

export default function MetricsHistoryChart({
  history,
  onClear,
  exportEnabled,
  imageName,
}) {
  const [mode, setMode] = useState("mse");
  const [exportError, setExportError] = useState("");
  const sectionRef = useRef(null);
  const latest = history.at(-1);
  const values = history.map((record) =>
    mode === "mse" ? record.mse : mode === "psnr" ? record.psnr_db : record.time_ms,
  );
  const finiteValues = values.filter(Number.isFinite);
  const finiteMaximum = finiteValues.length ? Math.max(...finiteValues) : 0;
  const infinityValue = finiteMaximum + (Math.abs(finiteMaximum) * 0.1 || 1);
  const plottedValues = values.map((value) =>
    mode === "psnr" && value === "INF" ? infinityValue : value,
  );
  const minimum = Math.min(...plottedValues);
  const maximum = Math.max(...plottedValues);
  const verticalPadding = (maximum - minimum) * 0.12 || 1;
  const yMinimum = minimum - verticalPadding;
  const yMaximum = maximum + verticalPadding;
  const width = Math.max(760, LEFT + RIGHT + (history.length - 1) * 112);
  const plotWidth = width - LEFT - RIGHT;
  const plotHeight = HEIGHT - TOP - BOTTOM;
  const x = (index) =>
    history.length === 1
      ? LEFT + plotWidth / 2
      : LEFT + (index / (history.length - 1)) * plotWidth;
  const y = (value) =>
    TOP + ((yMaximum - value) / (yMaximum - yMinimum)) * plotHeight;
  const polyline = plottedValues
    .map((value, index) => `${x(index)},${y(value)}`)
    .join(" ");

  const makeFilename = (artifact, extension) =>
    buildReportFilename({
      imageName,
      K: latest?.K,
      df: latest?.df,
      initMode: latest?.init_mode,
      artifact,
      extension,
      runId: latest?.run_id,
    });

  const saveChart = async () => {
    setExportError("");
    const svg = sectionRef.current?.querySelector('svg[role="img"]');
    try {
      await exportSvgAsPng(
        svg,
        makeFilename(`chart2_${mode}`, "png"),
        [
          `${imageName} | lịch sử ${MODES[mode].axis} | ${history.length} lần nén`,
          latest
            ? `Cấu hình gần nhất: K=${latest.K}, df=${latest.df}, init=${latest.init_mode} | MSE=${latest.mse} | PSNR=${latest.psnr_db} dB | time=${latest.time_ms} ms`
            : "",
        ],
      );
    } catch (error) {
      setExportError(error.message || "Không thể xuất biểu đồ 2.");
    }
  };

  const saveCsv = () => {
    setExportError("");
    try {
      exportHistoryCsv(history, makeFilename("metrics_history", "csv"));
    } catch (error) {
      setExportError(error.message || "Không thể xuất lịch sử CSV.");
    }
  };

  return (
    <section aria-labelledby="metrics-history-title" ref={sectionRef}>
      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
        <h3 id="metrics-history-title" className="h5 mb-0">So sánh tham số theo lịch sử ảnh</h3>
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            disabled={!exportEnabled || history.length === 0}
            onClick={saveChart}
          >
            Lưu biểu đồ 2 (PNG)
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={!exportEnabled || history.length === 0}
            onClick={saveCsv}
          >
            Xuất CSV
          </button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={onClear}>
            Xóa lịch sử biểu đồ
          </button>
        </div>
      </div>
      <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Chỉ số lịch sử">
        {Object.entries(MODES).map(([key, option]) => (
          <button
            type="button"
            className={`btn btn-sm ${mode === key ? "btn-primary" : "btn-outline-primary"}`}
            aria-pressed={mode === key}
            key={key}
            onClick={() => setMode(key)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="w-100 overflow-auto">
        <svg
          className="w-100"
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={`Lịch sử ${MODES[mode].axis}`}
        >
          <line x1={LEFT} y1={TOP} x2={LEFT} y2={HEIGHT - BOTTOM} stroke="#94a3b8" />
          <line
            x1={LEFT}
            y1={HEIGHT - BOTTOM}
            x2={width - RIGHT}
            y2={HEIGHT - BOTTOM}
            stroke="#94a3b8"
          />
          <text x="12" y="18" fill="#475569">{MODES[mode].axis}</text>
          {history.length > 1 && (
            <polyline
              points={polyline}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2"
            />
          )}
          {history.map((record, index) => {
            const value = plottedValues[index];
            const label = configLabel(record);
            const [cx, cy] = [x(index), y(value)];
            const tooltip = `${label} · ${MODES[mode].axis}: ${displayMetric(values[index], mode)} · comp_kb: ${record.comp_kb} KB`;
            return (
              <g key={`${record.image_fingerprint}-${record.run_id}`}>
                <circle cx={cx} cy={cy} r="5" fill="#2563eb" stroke="#fff" strokeWidth="2">
                  <title>{tooltip}</title>
                </circle>
                <text
                  x={cx}
                  y={HEIGHT - BOTTOM + 18}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#475569"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {history.length === 1 && (
        <p className="small text-secondary mb-0">Cần thêm lần nén để so sánh xu hướng.</p>
      )}
      {exportError && (
        <div className="alert alert-danger mt-2 mb-0" role="alert">
          {exportError}
        </div>
      )}
    </section>
  );
}
