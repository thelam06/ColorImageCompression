// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_UI_PREFERENCES,
  loadUiPreferences,
  saveUiPreferences,
  UI_PREFERENCES_KEY,
  UI_PREFERENCES_VERSION,
} from "./uiPreferences";

describe("UI preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads only valid UI preferences from the current version", () => {
    const storedPreferences = {
      version: UI_PREFERENCES_VERSION,
      activeView: "compress",
      showCharts: true,
      clusterChartMode: "rgb3d",
      rgbPlane: "gb",
      metricsChartMode: "time",
      history: [{ mse: 1 }],
      image: "data:image/png;base64,ignored",
    };
    window.localStorage.setItem(
      UI_PREFERENCES_KEY,
      JSON.stringify(storedPreferences),
    );

    expect(loadUiPreferences()).toEqual({
      activeView: "compress",
      showCharts: true,
      clusterChartMode: "rgb3d",
      rgbPlane: "gb",
      metricsChartMode: "time",
    });
  });

  it("uses safe defaults for invalid or outdated stored preferences", () => {
    window.localStorage.setItem(
      UI_PREFERENCES_KEY,
      JSON.stringify({
        version: UI_PREFERENCES_VERSION + 1,
        activeView: "compress",
      }),
    );
    expect(loadUiPreferences()).toEqual(DEFAULT_UI_PREFERENCES);

    window.localStorage.setItem(UI_PREFERENCES_KEY, "{invalid json");
    expect(loadUiPreferences()).toEqual(DEFAULT_UI_PREFERENCES);
  });

  it("saves only the supported UI state", () => {
    saveUiPreferences({
      ...DEFAULT_UI_PREFERENCES,
      activeView: "compress",
      showCharts: true,
      image: "data:image/png;base64,ignored",
      history: [{ mse: 1 }],
    });

    expect(JSON.parse(window.localStorage.getItem(UI_PREFERENCES_KEY))).toEqual({
      version: UI_PREFERENCES_VERSION,
      activeView: "compress",
      showCharts: true,
      clusterChartMode: "pca",
      rgbPlane: "rg",
      metricsChartMode: "mse",
    });
  });

  it("logs storage failures and continues with default preferences", () => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(loadUiPreferences()).toEqual(DEFAULT_UI_PREFERENCES);
    expect(warning).toHaveBeenCalledOnce();
  });

  it("does not throw when saving is unavailable", () => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });

    expect(() => saveUiPreferences(DEFAULT_UI_PREFERENCES)).not.toThrow();
    expect(warning).toHaveBeenCalledOnce();
  });
});
