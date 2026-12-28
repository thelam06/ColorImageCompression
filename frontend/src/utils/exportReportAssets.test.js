// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildReportFilename,
  downloadImage,
  exportHistoryCsv,
  exportSvgAsPng,
  getImageExtension,
} from "./exportReportAssets";

describe("report asset export utilities", () => {
  beforeEach(() => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn());
    URL.createObjectURL = vi.fn(() => "blob:export");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("creates sanitized, unique names that include run settings", () => {
    const options = {
      imageName: "../ảnh gốc.png",
      K: 16,
      df: 0.25,
      initMode: "wu_init",
      artifact: "chart1_RGB R-G",
      extension: ".png",
      runId: 3,
      timestamp: 0,
    };

    const first = buildReportFilename(options);
    const second = buildReportFilename(options);

    expect(first).toContain("anh_goc_K16_df0.25_wu_chart1_RGB_R-G_run3");
    expect(first).toMatch(/\.png$/);
    expect(second).not.toBe(first);
    expect(first).not.toMatch(/[<>:"/\\|?*]/);
  });

  it("infers the compressed output format from its data URL", () => {
    expect(getImageExtension("data:image/jpeg;base64,abc", "source.png")).toBe("jpg");
    expect(getImageExtension("data:image/bmp;base64,abc")).toBe("bmp");
    expect(getImageExtension("/results/image.webp", "source.webp")).toBe("webp");
  });

  it("downloads compressed image bytes as a named blob", async () => {
    await downloadImage(
      "data:image/png;base64,Y29tcHJlc3NlZA==",
      "out.png",
    );

    expect(fetch).not.toHaveBeenCalled();
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce();
    const downloadedBlob = URL.createObjectURL.mock.calls[0][0];
    expect(downloadedBlob.type).toBe("image/png");
    expect(downloadedBlob.size).toBe(10);
  });

  it("exports a white-background PNG from a cloned SVG with captions", async () => {
    class FakeImage {
      set src(value) {
        this.source = value;
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal("Image", FakeImage);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      set fillStyle(_value) {},
    });
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) =>
      callback(new Blob(["png"], { type: "image/png" })),
    );

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 50");
    await exportSvgAsPng(svg, "chart.png", ["K=16, df=0.25", "MSE=12"]);

    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/png",
    );
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:export");
  });

  it("exports CSV rows with escaped fields", async () => {
    exportHistoryCsv(
      [
        {
          image_name: 'sample,"image".png',
          image_fingerprint: "abc",
          run_id: 2,
          K: 16,
          df: 0.25,
          init_mode: "wu_init",
          mse: 12.5,
          psnr_db: "INF",
          time_ms: 20,
          comp_kb: 4,
        },
      ],
      "history.csv",
    );

    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce();
    const csvBlob = URL.createObjectURL.mock.calls[0][0];
    expect(csvBlob.type).toBe("text/csv;charset=utf-8");
    const reader = new FileReader();
    const csvText = new Promise((resolve) => {
      reader.onload = () => resolve(reader.result);
      reader.readAsText(csvBlob);
    });
    await expect(csvText).resolves.toContain('"sample,""image"".png"');
    await expect(csvText).resolves.toContain('"abc","2","16"');
  });
});
