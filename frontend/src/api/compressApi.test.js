// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compressImage } from "./compressApi";

function sseEvent(name, data) {
  return `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
}

describe("compressImage API adapter", () => {
  let requests;

  beforeEach(() => {
    vi.stubEnv("VITE_API_BASE_URL", "https://compression.example.test/");
    requests = [];
    class MockXMLHttpRequest {
      constructor() {
        this.upload = {};
        this.responseText = "";
        this.status = 200;
        this.timeout = 0;
        requests.push(this);
      }

      open(method, url) {
        this.method = method;
        this.url = url;
      }

      setRequestHeader(name, value) {
        this.headers ??= {};
        this.headers[name] = value;
      }

      send(body) {
        this.body = body;
        this.onSend?.();
      }

      emit(text) {
        this.responseText += text;
        this.onprogress?.({ loaded: new TextEncoder().encode(this.responseText).length });
      }

      finish() {
        this.onload?.();
      }

      abort() {
        this.onabort?.();
      }
    }
    vi.stubGlobal("XMLHttpRequest", MockXMLHttpRequest);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reports transfer and compute phases, then normalizes the final result", async () => {
    const file = new File(["image data"], "sample.png", { type: "image/png" });
    const onUploadProgress = vi.fn();
    const onUploadComplete = vi.fn();
    const onPhase = vi.fn();
    const onDownloadProgress = vi.fn();
    const promise = compressImage(
      file,
      { K: 16, df: 0.5, init_mode: "wu_init" },
      { onUploadProgress, onUploadComplete, onPhase, onDownloadProgress },
    );
    const request = requests[0];
    expect(request.method).toBe("POST");
    expect(request.url).toBe("https://compression.example.test/api/compress");
    expect(request.timeout).toBe(300_000);
    expect(request.headers.Accept).toBe("text/event-stream");
    expect(request.body.get("image")).toBe(file);
    expect(request.body.get("K")).toBe("16");
    expect(request.body.get("df")).toBe("0.5");
    expect(request.body.get("init_mode")).toBe("wu_init");

    request.upload.onprogress({ loaded: 100, total: 200, lengthComputable: true });
    request.upload.onload();
    request.emit(
      sseEvent("phase", { phase: "kmeans", status: "start" }),
    );
    request.emit(
      sseEvent("phase", {
        phase: "kmeans",
        status: "complete",
        elapsed_ms: 125,
      }),
    );
    request.emit(sseEvent("phase", { phase: "download", total_bytes: 500 }));
    request.emit(sseEvent("result", {
      output_url: "/results/compressed.png",
      mse: 12.5,
      psnr_db: 37.16,
      time_ms: 21,
      comp_kb: 4,
      image_fingerprint: "a".repeat(64),
      chart_data: {
        sampled_points: [[255, 0, 0]],
        sampled_labels: [0],
        centroids: [[250, 0, 0]],
        pca_points: [[1.5, -0.5]],
        pca_centroids: [[1.4, -0.4]],
        explained_variance_ratio: [0.8, 0.2],
      },
    }));
    request.finish();

    await expect(promise).resolves.toMatchObject({
      compressed_url: "/results/compressed.png",
      mse: 12.5,
      psnr_db: 37.16,
      time_ms: 21,
      comp_kb: 4,
      image_fingerprint: "a".repeat(64),
    });
    expect(onUploadProgress).toHaveBeenCalledWith({ loaded: 100, total: 200 });
    expect(onUploadComplete).toHaveBeenCalledOnce();
    expect(onPhase).toHaveBeenCalledWith({
      phase: "kmeans",
      status: "start",
    });
    expect(onPhase).toHaveBeenCalledWith({
      phase: "kmeans",
      status: "complete",
      elapsed_ms: 125,
    });
    expect(onPhase).toHaveBeenCalledWith({
      phase: "download",
      total_bytes: 500,
    });
    expect(onDownloadProgress).toHaveBeenCalled();
  });

  it("rejects malformed or oversized chart data", async () => {
    const promise = compressImage(new File(["x"], "sample.png"), {
      K: 8,
      df: 1,
      init_mode: "wu_init",
    });
    const request = requests[0];
    request.emit(sseEvent("result", {
      chart_data: {
        sampled_points: Array.from({ length: 2001 }, () => [0, 0, 0]),
      },
    }));
    request.finish();

    await expect(promise).rejects.toThrow("sampled_points");
  });

  it("reports download fallback when the result size is unavailable", async () => {
    const onPhase = vi.fn();
    const onDownloadProgress = vi.fn();
    const promise = compressImage(
      new File(["x"], "sample.png"),
      { K: 8, df: 1, init_mode: "wu_init" },
      { onPhase, onDownloadProgress },
    );
    const request = requests[0];
    request.emit(sseEvent("phase", { phase: "download" }));
    request.emit(sseEvent("result", {}));
    request.finish();

    await expect(promise).resolves.toMatchObject({ compressed_url: null });
    expect(onPhase).toHaveBeenCalledWith({ phase: "download" });
    expect(onDownloadProgress).toHaveBeenLastCalledWith({
      loaded: expect.any(Number),
      total: null,
    });
  });

  it("surfaces API errors returned before streaming starts", async () => {
    const promise = compressImage(new File(["x"], "sample.png"), {
      K: 8,
      df: 1,
      init_mode: "k-means++",
    });
    const request = requests[0];
    request.status = 422;
    request.responseText = JSON.stringify({ detail: "Invalid image" });
    request.finish();

    await expect(promise).rejects.toMatchObject({
      code: "api",
      message: "Invalid image",
    });
  });

  it("classifies network, timeout, and server-stream errors separately", async () => {
    const networkPromise = compressImage(new File(["x"], "sample.png"), {});
    requests[0].onerror();
    await expect(networkPromise).rejects.toMatchObject({ code: "network" });

    const timeoutPromise = compressImage(new File(["x"], "sample.png"), {});
    requests[1].ontimeout();
    await expect(timeoutPromise).rejects.toMatchObject({ code: "timeout" });

    const serverPromise = compressImage(new File(["x"], "sample.png"), {});
    requests[2].emit(sseEvent("error", {
      code: "server",
      message: "Compression failed",
    }));
    await expect(serverPromise).rejects.toMatchObject({
      code: "server",
      message: "Compression failed",
    });
  });

  it("rejects requests without a selected image", async () => {
    await expect(compressImage(null, {})).rejects.toThrow("Vui lòng chọn");
    expect(requests).toHaveLength(0);
  });
});
