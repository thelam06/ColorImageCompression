// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("App navigation", () => {
  it("navigates between the landing page and compression playground", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Thử nén ảnh" }));
    expect(screen.getByLabelText("Chọn hoặc kéo thả ảnh gốc")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Về trang chủ" }));
    expect(
      screen.getByRole("heading", {
        name: "Nén ảnh màu bằng K-Means RGB, giữ nhịp kiểm soát.",
      }),
    ).toBeInTheDocument();
  });

  it("changes the sample image when the initialization method changes", () => {
    render(<App />);
    const preview = screen.getByAltText("Xem trước K = 16");
    const wuImage = preview.getAttribute("src");

    fireEvent.click(screen.getByRole("button", { name: "K-Means++" }));

    expect(preview.getAttribute("src")).not.toBe(wuImage);
  });
});
