// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compressImage } from "../api/compressApi";
import CompressPlayground from "./CompressPlayground";

vi.mock("../api/compressApi", () => ({
  compressImage: vi.fn(),
}));

describe("CompressPlayground", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:original-image");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  function chooseImage(container) {
    const file = new File(["pixels"], "sample.png", { type: "image/png" });
    const fileInput = container.querySelector('input[type="file"]');
    fireEvent.change(fileInput, { target: { files: [file] } });
    return file;
  }

  it("enables compression after upload and displays the returned image and metrics", async () => {
    const { container } = render(<CompressPlayground />);
    const compressButton = screen.getByRole("button", { name: "Nén ảnh" });

    expect(compressButton).toBeDisabled();
    const file = chooseImage(container);
    expect(await screen.findByText(/sample\.png/)).toBeInTheDocument();
    expect(compressButton).toBeEnabled();

    compressImage.mockResolvedValue({
      compressed_url: "blob:compressed-image",
      mse: 12.5,
      psnr_db: 37.16,
      orig_kb: 10,
      comp_kb: 4,
      time_ms: 21,
    });
    fireEvent.click(compressButton);

    expect(await screen.findByAltText("Ảnh sau nén")).toHaveAttribute(
      "src",
      "blob:compressed-image",
    );
    expect(compressImage).toHaveBeenCalledWith(file, {
      K: 16,
      df: 0.5,
      init_mode: "wu_init",
    });
    expect(screen.getByText("12.5")).toBeInTheDocument();
    expect(screen.getByText("37.16 dB")).toBeInTheDocument();
  });

  it("shows a clear error when compression fails", async () => {
    const { container } = render(<CompressPlayground />);
    chooseImage(container);
    compressImage.mockRejectedValue(new Error("Service unavailable"));

    fireEvent.click(screen.getByRole("button", { name: "Nén ảnh" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service unavailable",
    );
  });
});
