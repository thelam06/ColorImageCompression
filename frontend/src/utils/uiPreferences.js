export const UI_PREFERENCES_KEY = "color-image-compression.ui-preferences";
export const UI_PREFERENCES_VERSION = 1;

export const DEFAULT_UI_PREFERENCES = {
  activeView: "landing",
  showCharts: false,
  clusterChartMode: "pca",
  rgbPlane: "rg",
  metricsChartMode: "mse",
};

const VALID_PAGES = new Set(["landing", "compress"]);
const VALID_CLUSTER_MODES = new Set(["pca", "voronoi", "rgb", "rgb3d"]);
const VALID_RGB_PLANES = new Set(["rg", "rb", "gb"]);
const VALID_METRICS_MODES = new Set(["mse", "psnr", "time"]);

function warnStorageError(action, error) {
  console.warn(`Không thể ${action} trạng thái giao diện.`, error);
}

export function loadUiPreferences() {
  try {
    const stored = window.localStorage.getItem(UI_PREFERENCES_KEY);
    if (!stored) return { ...DEFAULT_UI_PREFERENCES };

    const parsed = JSON.parse(stored);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed) ||
      parsed.version !== UI_PREFERENCES_VERSION
    ) {
      return { ...DEFAULT_UI_PREFERENCES };
    }

    return {
      activeView: VALID_PAGES.has(parsed.activeView)
        ? parsed.activeView
        : DEFAULT_UI_PREFERENCES.activeView,
      showCharts:
        typeof parsed.showCharts === "boolean"
          ? parsed.showCharts
          : DEFAULT_UI_PREFERENCES.showCharts,
      clusterChartMode: VALID_CLUSTER_MODES.has(parsed.clusterChartMode)
        ? parsed.clusterChartMode
        : DEFAULT_UI_PREFERENCES.clusterChartMode,
      rgbPlane: VALID_RGB_PLANES.has(parsed.rgbPlane)
        ? parsed.rgbPlane
        : DEFAULT_UI_PREFERENCES.rgbPlane,
      metricsChartMode: VALID_METRICS_MODES.has(parsed.metricsChartMode)
        ? parsed.metricsChartMode
        : DEFAULT_UI_PREFERENCES.metricsChartMode,
    };
  } catch (error) {
    warnStorageError("đọc", error);
    return { ...DEFAULT_UI_PREFERENCES };
  }
}

export function saveUiPreferences(preferences) {
  try {
    window.localStorage.setItem(
      UI_PREFERENCES_KEY,
      JSON.stringify({
        version: UI_PREFERENCES_VERSION,
        activeView: VALID_PAGES.has(preferences.activeView)
          ? preferences.activeView
          : DEFAULT_UI_PREFERENCES.activeView,
        showCharts:
          typeof preferences.showCharts === "boolean"
            ? preferences.showCharts
            : DEFAULT_UI_PREFERENCES.showCharts,
        clusterChartMode: VALID_CLUSTER_MODES.has(
          preferences.clusterChartMode,
        )
          ? preferences.clusterChartMode
          : DEFAULT_UI_PREFERENCES.clusterChartMode,
        rgbPlane: VALID_RGB_PLANES.has(preferences.rgbPlane)
          ? preferences.rgbPlane
          : DEFAULT_UI_PREFERENCES.rgbPlane,
        metricsChartMode: VALID_METRICS_MODES.has(preferences.metricsChartMode)
          ? preferences.metricsChartMode
          : DEFAULT_UI_PREFERENCES.metricsChartMode,
      }),
    );
  } catch (error) {
    warnStorageError("lưu", error);
  }
}
