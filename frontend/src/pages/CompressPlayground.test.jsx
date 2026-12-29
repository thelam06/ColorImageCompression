// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { compressImage } from "../api/compressApi";
import {
  buildReportFilename,
  downloadImage,
  exportHistoryCsv,
  exportSvgAsPng,
  getImageExtension,
} from "../utils/exportReportAssets";
import { DEFAULT_UI_PREFERENCES } from "../utils/uiPreferences";
import CompressPlayground from "./CompressPlayground";

vi.mock("../api/compressApi", () => ({
  compressImage: vi.fn(),
}));

vi.mock("../utils/exportReportAssets", () => ({
  buildReportFilename: vi.fn(
    ({ artifact, extension }) => `report_${artifact}.${extension}`,
  ),
  downloadImage: vi.fn().mockResolvedValue(undefined),
  exportHistoryCsv: vi.fn(),
  exportSvgAsPng: vi.fn().mockResolvedValue(undefined),
  getImageExtension: vi.fn(() => "png"),
}));

describe("CompressPlayground", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:original-image");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  function chooseImage(container) {
    const file = new File(["pixels"], "sample.png", {
      type: "image/png",
      lastModified: 1,
    });
    const fileInput = container.querySelector('input[type="file"]');
    fireEvent.change(fileInput, { target: { files: [file] } });
    return file;
  }

  function renderPlayground(initialPreferences = DEFAULT_UI_PREFERENCES) {
    function StatefulPlayground() {
      const [preferences, setPreferences] = useState({ ...initialPreferences });
      return (
        <CompressPlayground
          preferences={preferences}
          onPreferenceChange={(key, value) =>
            setPreferences((current) => ({ ...current, [key]: value }))
          }
        />
      );
    }

    return render(<StatefulPlayground />);
  }

  function makeResponse(overrides = {}) {
    return {
      compressed_url: "blob:compressed-image",
      image_fingerprint: "a".repeat(64),
      chart_data: {
        sampled_points: [[255, 0, 0], [0, 255, 0]],
        sampled_labels: [0, 1],
        centroids: [[250, 5, 0], [5, 250, 0]],
        pca_points: [[1.5, -0.5], [-1.5, 0.5]],
        pca_centroids: [[1.4, -0.4], [-1.4, 0.4]],
        explained_variance_ratio: [0.8, 0.2],
      },
      mse: 12.5,
      psnr_db: 37.16,
      orig_kb: 10,
      comp_kb: 4,
      time_ms: 21,
      ...overrides,
    };
  }

  it("enables compression after upload and displays the returned image and metrics", async () => {
    const { container } = renderPlayground();
    const compressButton = screen.getByRole("button", { name: "Nén ảnh" });

    expect(compressButton).toBeDisabled();
    expect(screen.getByRole("button", { name: "Tải ảnh nén" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Lưu biểu đồ 1 (PNG)" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Lưu biểu đồ 2 (PNG)" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Xem biểu đồ" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    const file = chooseImage(container);
    expect(await screen.findByText(/sample\.png/)).toBeInTheDocument();
    expect(compressButton).toBeEnabled();

    compressImage.mockResolvedValue(makeResponse());
    fireEvent.click(compressButton);

    expect(await screen.findByAltText("Ảnh sau nén")).toHaveAttribute(
      "src",
      "blob:compressed-image",
    );
    expect(compressImage).toHaveBeenCalledWith(
      file,
      expect.objectContaining({
        K: 16,
        df: 0.5,
        init_mode: "wu_init",
        timeoutMs: 300000,
      }),
      expect.objectContaining({
        onUploadProgress: expect.any(Function),
        onUploadComplete: expect.any(Function),
        onPhase: expect.any(Function),
        onDownloadProgress: expect.any(Function),
      }),
    );
    expect(screen.getByText("12.5")).toBeInTheDocument();
    expect(screen.getByText("37.16 dB")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tải ảnh nén" }));
    await waitFor(() => expect(downloadImage).toHaveBeenCalledOnce());
    expect(getImageExtension).toHaveBeenCalledWith(
      "blob:compressed-image",
      "sample.png",
    );
    expect(buildReportFilename).toHaveBeenCalledWith(
      expect.objectContaining({
        imageName: "sample.png",
        K: 16,
        df: 0.5,
        initMode: "wu_init",
        artifact: "compressed",
        extension: "png",
        runId: 1,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Xem biểu đồ" }));
    expect(await screen.findByRole("img", { name: "Phân bố pixel theo PCA 2D" }))
      .toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "RGB 2D" }));
    fireEvent.click(screen.getByRole("button", { name: "R–B" }));
    fireEvent.click(screen.getByRole("button", { name: "Voronoi" }));
    expect(screen.getByRole("img", { name: "Voronoi phân bố pixel trên PCA 2D" }))
      .toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "3D RGB" }));
    expect(screen.getByRole("img", { name: "Biểu đồ 3D RGB có thể xoay" }))
      .toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: "Góc xoay ngang" }), {
      target: { value: "90" },
    });
    expect(screen.getByRole("button", { name: "Lưu biểu đồ 1 (PNG)" }))
      .toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Lưu biểu đồ 1 (PNG)" }));
    await waitFor(() => expect(exportSvgAsPng).toHaveBeenCalledOnce());
    expect(buildReportFilename).toHaveBeenCalledWith(
      expect.objectContaining({ artifact: "chart1_RGB_3D", extension: "png" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "PSNR (dB)" }));
    fireEvent.click(screen.getByRole("button", { name: "Thời gian chạy (ms)" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu biểu đồ 2 (PNG)" }));
    fireEvent.click(screen.getByRole("button", { name: "Xuất CSV" }));
    await waitFor(() => expect(exportHistoryCsv).toHaveBeenCalledOnce());
    expect(buildReportFilename).toHaveBeenCalledWith(
      expect.objectContaining({ artifact: "chart2_time", extension: "png" }),
    );
    expect(screen.getByRole("img", { name: "Lịch sử Thời gian (ms)" }))
      .toBeInTheDocument();
    expect(compressImage).toHaveBeenCalledTimes(1);

    fireEvent.click(compressButton);
    await waitFor(() =>
      expect(screen.getAllByText("K=16, df=0.5, wu")).toHaveLength(2),
    );
    expect(compressImage).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Xóa lịch sử biểu đồ" }));
    await waitFor(() =>
      expect(screen.queryByRole("img", { name: "Lịch sử Thời gian (ms)" }))
        .not.toBeInTheDocument(),
    );
  });

  it("warns and softens Voronoi regions when cluster count is above 16", async () => {
    const { container } = renderPlayground();
    chooseImage(container);
    const centroids = Array.from({ length: 17 }, (_, index) => [
      index * 10,
      index * 8,
      index * 6,
    ]);
    compressImage.mockResolvedValue(
      makeResponse({
        chart_data: {
          ...makeResponse().chart_data,
          centroids,
          pca_centroids: centroids.map((_, index) => [index - 8, index % 3]),
        },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));
    await screen.findByAltText("Ảnh sau nén");
    fireEvent.click(screen.getByRole("button", { name: "Xem biểu đồ" }));
    fireEvent.click(screen.getByRole("button", { name: "Voronoi" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "K=17: vùng đã làm mờ",
    );
  });

  it("shows a waiting state and resets chart history when the image changes", async () => {
    const { container } = renderPlayground();
    fireEvent.click(screen.getByRole("button", { name: "Xem biểu đồ" }));
    expect(screen.getByRole("status")).toHaveTextContent("Chưa có lần nén nào");
    expect(screen.getByRole("button", { name: "Lưu biểu đồ 1 (PNG)" }))
      .toBeDisabled();
    expect(screen.getByRole("button", { name: "Lưu biểu đồ 2 (PNG)" }))
      .toBeDisabled();

    chooseImage(container);
    compressImage.mockResolvedValue(makeResponse());
    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));
    expect(await screen.findByRole("img", { name: "Phân bố pixel theo PCA 2D" }))
      .toBeInTheDocument();

    const differentFile = new File(["different pixels"], "different.png", {
      type: "image/png",
    });
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [differentFile] },
    });

    expect(await screen.findByRole("status")).toHaveTextContent("Chưa có lần nén nào");
    expect(screen.queryByRole("img", { name: "Phân bố pixel theo PCA 2D" }))
      .not.toBeInTheDocument();
  });

  it("keeps selected chart modes when the charts are hidden and shown again", async () => {
    const { container } = renderPlayground({
      ...DEFAULT_UI_PREFERENCES,
      showCharts: true,
      clusterChartMode: "rgb",
      rgbPlane: "gb",
      metricsChartMode: "time",
    });
    chooseImage(container);
    compressImage.mockResolvedValue(makeResponse());
    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));

    expect(
      await screen.findByRole("img", {
        name: "Phân bố pixel theo mặt phẳng G–B",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Lịch sử Thời gian (ms)" }))
      .toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ẩn biểu đồ" }));
    fireEvent.click(screen.getByRole("button", { name: "Xem biểu đồ" }));

    expect(
      screen.getByRole("img", {
        name: "Phân bố pixel theo mặt phẳng G–B",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Lịch sử Thời gian (ms)" }))
      .toBeInTheDocument();
    expect(screen.getByRole("button", { name: "G–B" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("warns for 4K images and shows upload, compute, and receive phases", async () => {
    const { container } = renderPlayground();
    chooseImage(container);
    const originalImage = await screen.findByAltText("Ảnh gốc");
    Object.defineProperty(originalImage, "naturalWidth", {
      configurable: true,
      value: 3840,
    });
    Object.defineProperty(originalImage, "naturalHeight", {
      configurable: true,
      value: 2160,
    });
    fireEvent.load(originalImage);
    expect(screen.getByText(/Ảnh độ phân giải lớn/)).toBeInTheDocument();
    expect(screen.getByText(/ETA xử lý/)).toBeInTheDocument();

    let resolveCompression;
    let progressCallbacks;
    compressImage.mockImplementation((_, __, callbacks) => {
      progressCallbacks = callbacks;
      return new Promise((resolve) => {
        resolveCompression = resolve;
      });
    });
    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));
    expect(screen.getByText("Đang tải ảnh lên")).toBeInTheDocument();

    act(() =>
      progressCallbacks.onUploadProgress({ loaded: 1024, total: 2048 }),
    );
    expect(screen.getByText(/1\.0 KB \/ 2\.0 KB/)).toBeInTheDocument();
    act(() => progressCallbacks.onUploadComplete());
    expect(screen.getByText("Đang chờ xử lý ảnh")).toBeInTheDocument();

    act(() =>
      progressCallbacks.onPhase({
        phase: "nni",
        status: "start",
      }),
    );
    expect(screen.getAllByText("Giảm mẫu NNI")).toHaveLength(2);
    act(() =>
      progressCallbacks.onPhase({
        phase: "kmeans",
        status: "start",
      }),
    );
    expect(screen.getByText("Phân cụm K-Means")).toBeInTheDocument();
    act(() => progressCallbacks.onPhase({ phase: "download" }));
    expect(screen.getByText("Đang nhận kết quả")).toBeInTheDocument();
    act(() =>
      progressCallbacks.onDownloadProgress({ loaded: 512, total: null }),
    );
    expect(screen.getByText(/Đang nhận kết quả · đã nhận/)).toBeInTheDocument();

    resolveCompression(makeResponse());
    expect(await screen.findByAltText("Ảnh sau nén")).toBeInTheDocument();
  });

  it("reassures the user when compute takes longer than its estimate", async () => {
    vi.useFakeTimers();
    const { container } = renderPlayground();
    chooseImage(container);
    const originalImage = screen.getByAltText("Ảnh gốc");
    Object.defineProperty(originalImage, "naturalWidth", {
      configurable: true,
      value: 3840,
    });
    Object.defineProperty(originalImage, "naturalHeight", {
      configurable: true,
      value: 2160,
    });
    fireEvent.load(originalImage);

    let progressCallbacks;
    let resolveCompression;
    compressImage.mockImplementation((_, __, callbacks) => {
      progressCallbacks = callbacks;
      return new Promise((resolve) => {
        resolveCompression = resolve;
      });
    });
    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));
    act(() =>
      progressCallbacks.onPhase({
        phase: "nni",
        status: "start",
      }),
    );
    act(() => vi.advanceTimersByTime(11_000));

    expect(screen.getByText(/Đang xử lý ảnh độ phân giải lớn, vẫn hoạt động/))
      .toBeInTheDocument();

    await act(async () => {
      resolveCompression(makeResponse());
    });
  });

  it("uses the response fingerprint to reset colliding file metadata history", async () => {
    const { container } = renderPlayground();
    chooseImage(container);
    fireEvent.click(screen.getByRole("button", { name: "Xem biểu đồ" }));
    compressImage
      .mockResolvedValueOnce(makeResponse({ image_fingerprint: "a".repeat(64) }))
      .mockResolvedValueOnce(makeResponse({ image_fingerprint: "b".repeat(64) }));

    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));
    expect(await screen.findAllByText("K=16, df=0.5, wu")).toHaveLength(1);

    const collidingFile = new File(["pixles"], "sample.png", {
      type: "image/png",
      lastModified: 1,
    });
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [collidingFile] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));

    await waitFor(() =>
      expect(screen.getAllByText("K=16, df=0.5, wu")).toHaveLength(1),
    );
    expect(compressImage).toHaveBeenCalledTimes(2);
  });

  it("shows a clear error when compression fails", async () => {
    const { container } = renderPlayground();
    chooseImage(container);
    compressImage.mockRejectedValue(new Error("Service unavailable"));

    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service unavailable",
    );
  });
});
