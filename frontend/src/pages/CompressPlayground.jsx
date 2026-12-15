import { useState } from "react";
import ConfigSidebar from "../components/ConfigSidebar";
import ImageComparisonStage from "../components/ImageComparisonStage";
import MetricsSidebar from "../components/MetricsSidebar";
import { compressImage } from "../api/compressApi";

const DEFAULT_CONFIG = {
  K: 16,
  nniEnabled: true,
  df: 0.5,
  wuEnabled: true,
};

export default function CompressPlayground() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [compressedUrl, setCompressedUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setConfig(DEFAULT_CONFIG);
    setFile(null);
    setResult(null);
    setCompressedUrl("");
    setError("");
  };

  const onFileSelected = (selected) => {
    setFile(selected);
    setResult(null);
    setCompressedUrl("");
    setError("");
  };

  const runCompression = async () => {
    if (!file) return;

    setLoading(true);
    setError("");
    setResult(null);
    setCompressedUrl("");

    try {
      const response = await compressImage(file, {
        K: config.K,
        df: config.nniEnabled ? config.df : 1.0,
        init_mode: config.wuEnabled ? "wu_init" : "k-means++",
      });
      setResult(response);
      setCompressedUrl(response.compressed_url);
    } catch (requestError) {
      setError(requestError.message || "Không thể nén ảnh.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container-fluid playground px-3 px-xl-4 py-4">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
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
            loading={loading}
            onFileSelected={onFileSelected}
          />
        </div>
        <div className="col-xl-2 col-lg-3">
          <MetricsSidebar result={result} config={config} />
        </div>
      </div>
    </main>
  );
}
