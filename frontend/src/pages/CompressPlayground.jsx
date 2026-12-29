import { useRef, useState } from "react";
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

const DEFAULT_CONFIG = {
  K: 16,
  nniEnabled: true,
  df: 0.5,
  wuEnabled: true,
};

function getFileIdentity(file) {
  return JSON.stringify([file.name, file.size, file.lastModified]);
}

export default function CompressPlayground({
  preferences = DEFAULT_UI_PREFERENCES,
  onPreferenceChange = () => {},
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
  const [chartHistoryByImage, setChartHistoryByImage] = useState({});
  const [imageIdentity, setImageIdentity] = useState("");
  const activeImageIdentity = useRef("");
  const selectionSequence = useRef(0);
  const runSequence = useRef(0);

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
        df: requestConfig.nniEnabled ? requestConfig.df : 1.0,
        init_mode: requestConfig.wuEnabled ? "wu_init" : "k-means++",
      });
      if (
        selectionSequence.current !== requestSelection ||
        activeImageIdentity.current !== requestIdentity
      ) {
        return;
      }

      setResult(response);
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
          />
        </div>
        <div className="col-xl-8 col-lg-6">
          <ImageComparisonStage
            file={file}
            compressedUrl={compressedUrl}
            downloadFilename={downloadFilename}
            onDownloadCompressed={downloadCompressedImage}
            loading={loading}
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
