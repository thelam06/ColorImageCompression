import { useEffect, useRef, useState } from "react";
import ConfigSidebar from "../components/ConfigSidebar";
import ChartsSection from "../components/ChartsSection";
import ImageComparisonStage from "../components/ImageComparisonStage";
import MetricsSidebar from "../components/MetricsSidebar";
import { compressImage } from "../api/compressApi";
import {
  buildReportFilename,
  downloadImage,
  getImageExtension,
} from "../utils/exportReportAssets";
import { DEFAULT_UI_PREFERENCES } from "../utils/uiPreferences";
import {
  DEFAULT_MS_PER_PIXEL_CLUSTER,
  estimateCompressionTime,
  estimateNetworkEtaSeconds,
  updateCompressionCalibration,
  updateEma,
} from "../utils/estimateCompressionTime";

const LARGE_IMAGE_PIXEL_THRESHOLD = 8_000_000;
const PHASE_LABELS = {
  decode: "Đọc ảnh gốc",
  nni: "Giảm mẫu NNI",
  init: "Khởi tạo tâm",
  kmeans: "Phân cụm K-Means",
  mapping: "Ánh xạ & lưu",
  metrics: "Đánh giá chất lượng",
  finalize: "Tạo dữ liệu biểu đồ",
  download: "Đang nhận kết quả",
};

const DEFAULT_CONFIG = {
  K: 16,
  nniEnabled: true,
  df: 0.5,
  wuEnabled: true,
};

function getFileIdentity(file) {
  return JSON.stringify([file.name, file.size, file.lastModified]);
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatEta(seconds) {
  if (!Number.isFinite(seconds)) return "";
  return seconds < 1 ? "dưới 1 giây" : `khoảng ${Math.ceil(seconds)} giây`;
}

export default function CompressPlayground({
  preferences = DEFAULT_UI_PREFERENCES,
  onPreferenceChange = () => {},
  compressionCalibration: sharedCalibration,
}) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [compressedUrl, setCompressedUrl] = useState("");
  const [runMetadata, setRunMetadata] = useState(null);
  const [downloadFilename, setDownloadFilename] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");
  const [imageDimensions, setImageDimensions] = useState(null);
  const [progress, setProgress] = useState({
    phase: "idle",
    phaseElapsedSeconds: 0,
  });
  const [chartHistoryByImage, setChartHistoryByImage] = useState({});
  const [imageIdentity, setImageIdentity] = useState("");
  const activeImageIdentity = useRef("");
  const selectionSequence = useRef(0);
  const runSequence = useRef(0);
  const phaseStartedAt = useRef(0);
  const activePhase = useRef("idle");
  const uploadMeasurement = useRef({ loaded: 0, at: 0, speed: null });
  const downloadMeasurement = useRef({ loaded: 0, at: 0, speed: null });
  const localCalibration = useRef({ stageRates: {} });
  const compressionCalibration = sharedCalibration || localCalibration;

  const effectiveDf = config.nniEnabled ? config.df : 1;
  const initMode = config.wuEnabled ? "wu_init" : "k-means++";
  const computeEstimate = imageDimensions
    ? estimateCompressionTime({
        ...imageDimensions,
        K: config.K,
        df: effectiveDf,
        initMode,
        calibration: compressionCalibration.current,
        msPerPixelCluster: DEFAULT_MS_PER_PIXEL_CLUSTER,
      })
    : null;
  const largeImageWarning = Boolean(
    imageDimensions &&
      imageDimensions.width * imageDimensions.height >=
        LARGE_IMAGE_PIXEL_THRESHOLD,
  );

  useEffect(() => {
    if (!loading) return undefined;
    const timer = window.setInterval(() => {
      if (!phaseStartedAt.current) return;
      setProgress((current) => ({
        ...current,
        phaseElapsedSeconds: Math.floor(
          (Date.now() - phaseStartedAt.current) / 1000,
        ),
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading]);

  const reset = () => {
    selectionSequence.current += 1;
    activeImageIdentity.current = "";
    setConfig(DEFAULT_CONFIG);
    setFile(null);
    setResult(null);
    setCompressedUrl("");
    setRunMetadata(null);
    setDownloadFilename("");
    setError("");
    setExportError("");
    setImageDimensions(null);
    activePhase.current = "idle";
    setProgress({ phase: "idle", phaseElapsedSeconds: 0 });
    setChartHistoryByImage({});
    setImageIdentity("");
  };

  const onFileSelected = (selected) => {
    selectionSequence.current += 1;
    const nextIdentity = getFileIdentity(selected);
    if (activeImageIdentity.current !== nextIdentity) {
      setChartHistoryByImage({ [nextIdentity]: [] });
    }
    activeImageIdentity.current = nextIdentity;
    setImageIdentity(nextIdentity);
    setFile(selected);
    setImageDimensions(null);
    setResult(null);
    setCompressedUrl("");
    setRunMetadata(null);
    setDownloadFilename("");
    setError("");
    setExportError("");
  };

  const runCompression = async () => {
    if (!file) return;

    const requestFile = file;
    const requestIdentity = getFileIdentity(requestFile);
    const requestSelection = selectionSequence.current;
    const requestConfig = { ...config };
    const requestDf = requestConfig.nniEnabled ? requestConfig.df : 1;
    const requestInitMode = requestConfig.wuEnabled ? "wu_init" : "k-means++";
    const requestEstimate = imageDimensions
      ? estimateCompressionTime({
          ...imageDimensions,
          K: requestConfig.K,
          df: requestDf,
          initMode: requestInitMode,
          calibration: compressionCalibration.current,
          msPerPixelCluster: DEFAULT_MS_PER_PIXEL_CLUSTER,
        })
      : null;
    phaseStartedAt.current = Date.now();
    activePhase.current = "upload";
    uploadMeasurement.current = { loaded: 0, at: Date.now(), speed: null };
    downloadMeasurement.current = { loaded: 0, at: 0, speed: null };
    setProgress({
      phase: "upload",
      stageLabel: "Đang tải ảnh lên",
      phaseElapsedSeconds: 0,
      computeEstimate: requestEstimate,
    });
    setLoading(true);
    setError("");
    setExportError("");
    setResult(null);
    setCompressedUrl("");
    setRunMetadata(null);
    setDownloadFilename("");

    try {
      const response = await compressImage(requestFile, {
        K: requestConfig.K,
        df: requestDf,
        init_mode: requestInitMode,
        timeoutMs: 300_000,
      }, {
        onUploadProgress: ({ loaded, total }) => {
          if (selectionSequence.current !== requestSelection) return;
          const now = Date.now();
          const previous = uploadMeasurement.current;
          const elapsed = (now - previous.at) / 1000;
          const sampleSpeed =
            elapsed > 0 && loaded > previous.loaded
              ? (loaded - previous.loaded) / elapsed
              : null;
          const speed =
            sampleSpeed === null
              ? previous.speed
              : updateEma(previous.speed, sampleSpeed);
          uploadMeasurement.current = { loaded, at: now, speed };
          setProgress((current) => ({
            ...current,
            uploadEtaSeconds:
              total == null
                ? null
                : estimateNetworkEtaSeconds(total - loaded, speed),
            uploadedLabel: [
              total == null
                ? `Đã gửi ${formatBytes(loaded)}`
                : `${formatBytes(loaded)} / ${formatBytes(total)}`,
              speed ? `${formatBytes(speed)}/giây` : "",
              speed && total != null
                ? `còn ${formatEta(
                    estimateNetworkEtaSeconds(total - loaded, speed),
                  )}`
                : "",
            ]
              .filter(Boolean)
              .join(" · "),
          }));
        },
        onUploadComplete: () => {
          if (selectionSequence.current !== requestSelection) return;
          if (activePhase.current !== "compute") {
            activePhase.current = "compute";
            phaseStartedAt.current = Date.now();
          }
          setProgress((current) => ({
            ...current,
            phase: "compute",
            stage: null,
            stageLabel: "Đang chờ xử lý ảnh",
            phaseElapsedSeconds: 0,
          }));
        },
        onPhase: (event) => {
          if (selectionSequence.current !== requestSelection) return;
          const nextPhase = event.phase === "download" ? "download" : "compute";
          if (activePhase.current !== nextPhase) {
            activePhase.current = nextPhase;
            phaseStartedAt.current = Date.now();
          }
          if (nextPhase === "download") {
            downloadMeasurement.current = {
              loaded: 0,
              at: Date.now(),
              speed: null,
            };
          }
          setProgress((current) => ({
            ...current,
            phase: nextPhase,
            stage: event.phase,
            stageLabel:
              event.status === "complete"
                ? `Hoàn tất: ${PHASE_LABELS[event.phase] || "Bước xử lý"}`
                : PHASE_LABELS[event.phase] || "Đang xử lý ảnh",
            stageElapsedMs:
              event.status === "complete" ? event.elapsed_ms : null,
            phaseElapsedSeconds:
              activePhase.current === nextPhase &&
              current.phase === nextPhase
                ? current.phaseElapsedSeconds
                : 0,
            downloadTotalBytes: event.total_bytes ?? null,
          }));
        },
        onDownloadProgress: ({ loaded, total }) => {
          if (selectionSequence.current !== requestSelection) return;
          const now = Date.now();
          const previous = downloadMeasurement.current;
          const elapsed = (now - previous.at) / 1000;
          const sampleSpeed =
            elapsed > 0 && loaded > previous.loaded
              ? (loaded - previous.loaded) / elapsed
              : null;
          const speed =
            sampleSpeed === null
              ? previous.speed
              : updateEma(previous.speed, sampleSpeed);
          downloadMeasurement.current = { loaded, at: now, speed };
          setProgress((current) => ({
            ...current,
            downloadedLabel:
              total && speed
                ? `${formatBytes(loaded)} / ${formatBytes(total)} · ${formatBytes(
                    speed,
                  )}/giây · còn ${formatEta(
                    estimateNetworkEtaSeconds(total - loaded, speed),
                  )}`
                : `Đang nhận kết quả · đã nhận ${formatBytes(loaded)}`,
          }));
        },
      });
      if (
        selectionSequence.current !== requestSelection ||
        activeImageIdentity.current !== requestIdentity
      ) {
        return;
      }

      setResult(response);
      if (requestEstimate && response.stage_times_ms) {
        compressionCalibration.current = updateCompressionCalibration(
          compressionCalibration.current,
          {
            stageTimesMs: response.stage_times_ms,
            stageUnits: requestEstimate.stageUnits,
          },
        );
      }
      setCompressedUrl(response.compressed_url);
      runSequence.current += 1;
      const currentRun = {
        image_name: requestFile.name,
        image_fingerprint: response.image_fingerprint,
        mse: response.mse,
        psnr_db: response.psnr_db,
        time_ms: response.time_ms,
        comp_kb: response.comp_kb,
        K: requestConfig.K,
        df: requestConfig.nniEnabled ? requestConfig.df : 1.0,
        init_mode: requestConfig.wuEnabled ? "wu_init" : "k-means++",
        run_id: runSequence.current,
      };
      setRunMetadata(currentRun);
      setDownloadFilename(
        buildReportFilename({
          imageName: requestFile.name,
          K: currentRun.K,
          df: currentRun.df,
          initMode: currentRun.init_mode,
          artifact: "compressed",
          extension: getImageExtension(response.compressed_url, requestFile.name),
          runId: currentRun.run_id,
        }),
      );
      const record = {
        ...currentRun,
      };
      setChartHistoryByImage((current) => {
        const existing = current[requestIdentity] || [];
        const existingFingerprint = existing.find(
          (entry) => entry.image_fingerprint,
        )?.image_fingerprint;
        const fingerprintChanged =
          existingFingerprint &&
          response.image_fingerprint &&
          existingFingerprint !== response.image_fingerprint;
        return {
          ...current,
          [requestIdentity]: [...(fingerprintChanged ? [] : existing), record],
        };
      });
    } catch (requestError) {
      if (selectionSequence.current === requestSelection) {
        setError(requestError.message || "Không thể nén ảnh.");
      }
    } finally {
      setLoading(false);
      if (selectionSequence.current === requestSelection) {
        activePhase.current = "idle";
        setProgress({ phase: "idle", phaseElapsedSeconds: 0 });
      }
    }
  };

  const downloadCompressedImage = async () => {
    if (!compressedUrl || !downloadFilename) return;
    setExportError("");
    try {
      await downloadImage(compressedUrl, downloadFilename);
    } catch (downloadError) {
      setExportError(downloadError.message || "Không thể tải ảnh sau nén.");
    }
  };

  const chartHistory = chartHistoryByImage[imageIdentity] || [];

  return (
    <main className="container-fluid playground px-3 px-xl-4 py-4">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {exportError && (
        <div className="alert alert-danger" role="alert">
          {exportError}
        </div>
      )}
      <div className="row g-3">
        <div className="col-xl-2 col-lg-3">
          <ConfigSidebar
            config={config}
            onChange={setConfig}
            onCompress={runCompression}
            onReset={reset}
            loading={loading}
            hasFile={Boolean(file)}
            estimatedRange={computeEstimate}
            largeImageWarning={largeImageWarning}
          />
        </div>
        <div className="col-xl-8 col-lg-6">
          <ImageComparisonStage
            file={file}
            compressedUrl={compressedUrl}
            downloadFilename={downloadFilename}
            onDownloadCompressed={downloadCompressedImage}
            loading={loading}
            progress={{
              ...progress,
              computeOverEstimate:
                progress.phase === "compute" &&
                Boolean(
                  progress.computeEstimate &&
                    progress.phaseElapsedSeconds >
                      progress.computeEstimate.maxSeconds,
                ),
              computeEstimateLabel: progress.computeEstimate
                ? `Ước tính ban đầu ${progress.computeEstimate.minSeconds}–${progress.computeEstimate.maxSeconds} giây · đã ${progress.phaseElapsedSeconds} giây`
                : `Đang tính toán · đã ${progress.phaseElapsedSeconds} giây`,
              phaseElapsedLabel: `${progress.phaseElapsedSeconds || 0} giây`,
            }}
            onImageDimensions={(selectedFile, dimensions) => {
              if (
                activeImageIdentity.current === getFileIdentity(selectedFile)
              ) {
                setImageDimensions(dimensions);
              }
            }}
            onFileSelected={onFileSelected}
          />
        </div>
        <div className="col-xl-2 col-lg-3">
          <MetricsSidebar result={result} config={config} />
        </div>
      </div>
      <ChartsSection
        showCharts={preferences.showCharts}
        onToggle={() =>
          onPreferenceChange("showCharts", !preferences.showCharts)
        }
        clusterChartMode={preferences.clusterChartMode}
        onClusterChartModeChange={(mode) =>
          onPreferenceChange("clusterChartMode", mode)
        }
        rgbPlane={preferences.rgbPlane}
        onRgbPlaneChange={(plane) => onPreferenceChange("rgbPlane", plane)}
        metricsChartMode={preferences.metricsChartMode}
        onMetricsChartModeChange={(mode) =>
          onPreferenceChange("metricsChartMode", mode)
        }
        chartData={result?.chart_data}
        history={chartHistory}
        exportMetadata={runMetadata}
        onClearHistory={() =>
          setChartHistoryByImage((current) => ({
            ...current,
            [imageIdentity]: [],
          }))
        }
      />
    </main>
  );
}
