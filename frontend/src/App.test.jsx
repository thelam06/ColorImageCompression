// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import {
  DEFAULT_UI_PREFERENCES,
  UI_PREFERENCES_KEY,
  UI_PREFERENCES_VERSION,
} from "./utils/uiPreferences";

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("App navigation", () => {
  it("navigates between the landing page and compression playground", () => {
    render(<App />);

    fireEvent.click(
      within(screen.getByRole("navigation")).getByRole("button", {
        name: "Thử nén ảnh",
      }),
    );
    expect(screen.getByLabelText("Chọn hoặc kéo thả ảnh gốc")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Về trang chủ" }));
    expect(
      screen.getByRole("heading", {
        name: "Nén ảnh màu bằng K-Means RGB",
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

  it("restores the playground and chart waiting state without restoring session data", () => {
    window.localStorage.setItem(
      UI_PREFERENCES_KEY,
      JSON.stringify({
        version: UI_PREFERENCES_VERSION,
        ...DEFAULT_UI_PREFERENCES,
        activeView: "compress",
        showCharts: true,
      }),
    );

    render(<App />);

    expect(screen.getByLabelText("Chọn hoặc kéo thả ảnh gốc")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ẩn biểu đồ" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chưa có lần nén nào");
    expect(screen.queryByAltText("Ảnh sau nén")).not.toBeInTheDocument();
  });

  it("persists the existing landing and compress page values", () => {
    render(<App />);

    fireEvent.click(
      within(screen.getByRole("navigation")).getByRole("button", {
        name: "Thử nén ảnh",
      }),
    );
    expect(JSON.parse(window.localStorage.getItem(UI_PREFERENCES_KEY)).activeView)
      .toBe("compress");

    fireEvent.click(screen.getByRole("button", { name: "Về trang chủ" }));
    expect(JSON.parse(window.localStorage.getItem(UI_PREFERENCES_KEY)).activeView)
      .toBe("landing");
  });
});
