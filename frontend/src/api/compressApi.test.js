// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compressImage } from "./compressApi";

describe("compressImage API adapter", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_BASE_URL", "https://compression.example.test/");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends the image and compression options, then normalizes the output URL", async () => {
    const file = new File(["image data"], "sample.png", { type: "image/png" });
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        output_url: "/results/compressed.png",
        mse: 12.5,
        psnr_db: 37.16,
        time_ms: 21,
        comp_kb: 4,
        image_fingerprint: "a".repeat(64),
        chart_data: {
          sampled_points: [[255, 0, 0]],
          sampled_labels: [0],
          centroids: [[250, 5, 0]],
          pca_points: [[1.5, -0.5]],
          pca_centroids: [[1.4, -0.4]],
          explained_variance_ratio: [0.8, 0.2],
        },
      }),
    });

    const result = await compressImage(file, {
      K: 16,
      df: 0.5,
      init_mode: "wu_init",
    });

    expect(fetch).toHaveBeenCalledWith(
      "https://compression.example.test/api/compress",
      expect.objectContaining({ method: "POST" }),
    );
    const formData = fetch.mock.calls[0][1].body;
    expect(formData.get("image")).toBe(file);
    expect(formData.get("K")).toBe("16");
    expect(formData.get("df")).toBe("0.5");
    expect(formData.get("init_mode")).toBe("wu_init");
    expect(result).toMatchObject({
      compressed_url: "/results/compressed.png",
      mse: 12.5,
      psnr_db: 37.16,
      time_ms: 21,
      comp_kb: 4,
      image_fingerprint: "a".repeat(64),
      chart_data: {
        sampled_points: [[255, 0, 0]],
        pca_points: [[1.5, -0.5]],
      },
    });
  });

  it("rejects malformed or oversized chart data", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        chart_data: {
          sampled_points: Array.from({ length: 2001 }, () => [0, 0, 0]),
        },
      }),
    });

    await expect(
      compressImage(new File(["x"], "sample.png"), {
        K: 8,
        df: 1,
        init_mode: "wu_init",
      }),
    ).rejects.toThrow("sampled_points");
  });

  it("surfaces an HTTP error returned by the service", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ detail: "Invalid image" }),
    });

    await expect(
      compressImage(new File(["x"], "sample.png"), {
        K: 8,
        df: 1,
        init_mode: "k-means++",
      }),
    ).rejects.toThrow("Invalid image");
  });

  it("normalizes network errors and rejects a missing image", async () => {
    fetch.mockRejectedValue(new TypeError("offline"));

    await expect(
      compressImage(new File(["x"], "sample.png"), {
        K: 8,
        df: 1,
        init_mode: "wu_init",
      }),
    ).rejects.toThrow("Không thể kết nối");

    await expect(compressImage(null, {})).rejects.toThrow("Vui lòng chọn");
  });
});
