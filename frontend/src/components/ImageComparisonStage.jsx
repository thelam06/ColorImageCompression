import { useEffect, useRef, useState } from "react";

export default function ImageComparisonStage({
  file,
  compressedUrl,
  downloadFilename,
  onDownloadCompressed,
  loading,
  onFileSelected,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectFile = (selected) => {
    if (selected?.type.startsWith("image/")) {
      onFileSelected(selected);
    }
  };

  return (
    <section className="comparison-stage">
      <div className="row g-3 h-100">
        <div className="col-md-6">
          <div
            className={`image-card card h-100 ${dragging ? "dragging" : ""}`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              selectFile(event.dataTransfer.files?.[0]);
            }}
          >
            <div className="card-header fw-semibold">Ảnh gốc</div>
            <button
              className="image-dropzone flex-grow-1 border-0 bg-transparent p-3"
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-label="Chọn hoặc kéo thả ảnh gốc"
            >
              {previewUrl ? (
                <img className="comparison-image" src={previewUrl} alt="Ảnh gốc" />
              ) : (
                <div className="drop-placeholder">
                  <div className="fs-3 mb-2">↧</div>
                  <strong>Kéo thả ảnh vào đây</strong>
                  <div className="text-secondary small mt-1">hoặc bấm để chọn file</div>
                </div>
              )}
            </button>
            {file && (
              <div className="card-footer small text-secondary">
                {file.name} · {(file.size / 1024).toFixed(1)} KB
              </div>
            )}
            <input
              ref={inputRef}
              className="d-none"
              type="file"
              accept="image/*"
              onChange={(event) => selectFile(event.target.files?.[0])}
            />
          </div>
        </div>

        <div className="col-md-6">
          <div className="image-card card h-100">
            <div className="card-header d-flex justify-content-between align-items-center gap-2">
              <span className="fw-semibold">Ảnh sau nén</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                disabled={!compressedUrl || loading}
                onClick={onDownloadCompressed}
                title={downloadFilename || undefined}
              >
                Tải ảnh nén
              </button>
            </div>
            <div className="flex-grow-1 d-flex align-items-center justify-content-center p-3">
              {loading ? (
                <div className="text-center" role="status">
                  <div className="spinner-border text-primary mb-2" />
                  <div className="small text-secondary">Đang xử lý ảnh...</div>
                </div>
              ) : compressedUrl ? (
                <img className="comparison-image" src={compressedUrl} alt="Ảnh sau nén" />
              ) : (
                <div className="text-secondary text-center">
                  Chọn ảnh và bấm <strong>Nén ảnh</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
