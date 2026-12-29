export const DEFAULT_MS_PER_PIXEL_CLUSTER = 0.0002;
const MAX_CALIBRATION_SAMPLES = 5;
const BASELINE_STAGE_SHARES = {
  decode: 0.05,
  nni: 0.1,
  init: 0.05,
  kmeans: 0.55,
  mapping: 0.2,
  metrics: 0.03,
  finalize: 0.02,
};

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function getStageUnits({ width, height, sampledPixels, K, initMode }) {
  const originalPixels = width * height;
  const initModeMultiplier = initMode === "k-means++" ? 1.15 : 1;
  return {
    decode: originalPixels,
    nni: originalPixels,
    init: sampledPixels * K * initModeMultiplier,
    kmeans: sampledPixels * K,
    mapping: originalPixels * K,
    metrics: originalPixels,
    finalize: Math.max(1, Math.min(sampledPixels, 2000) * K),
  };
}

export function updateEma(previous, sample, alpha = 0.25) {
  if (!Number.isFinite(sample) || sample < 0) return previous;
  if (!Number.isFinite(previous) || previous < 0) return sample;
  return previous + alpha * (sample - previous);
}

export function estimateNetworkEtaSeconds(remainingBytes, bytesPerSecond) {
  if (
    !Number.isFinite(remainingBytes) ||
    remainingBytes < 0 ||
    !Number.isFinite(bytesPerSecond) ||
    bytesPerSecond <= 0
  ) {
    return null;
  }
  return remainingBytes / bytesPerSecond;
}

export function estimateCompressionTime({
  width,
  height,
  K,
  df,
  initMode,
  calibration = {},
  msPerPixelCluster = DEFAULT_MS_PER_PIXEL_CLUSTER,
}) {
  if (
    ![width, height, K, df, msPerPixelCluster].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0 ||
    K <= 0 ||
    df <= 0 ||
    df > 1 ||
    msPerPixelCluster <= 0
  ) {
    return null;
  }

  const sampledPixels =
    Math.max(1, Math.round(width * df)) *
    Math.max(1, Math.round(height * df));
  const stageUnits = getStageUnits({
    width,
    height,
    sampledPixels,
    K,
    initMode,
  });
  const calibratedRates = calibration.stageRates || {};
  const initMultiplier = initMode === "k-means++" ? 1.15 : 1;
  const baselineSeconds =
    (sampledPixels * K * msPerPixelCluster * initMultiplier) / 1000;
  let expectedSeconds = 0;
  let calibratedStages = 0;
  const stageEstimates = {};

  for (const [stage, units] of Object.entries(stageUnits)) {
    const rate = median(calibratedRates[stage] || []);
    if (rate !== null) {
      stageEstimates[stage] = (units * rate) / 1000;
      calibratedStages += 1;
    } else {
      stageEstimates[stage] =
        baselineSeconds * (BASELINE_STAGE_SHARES[stage] || 0);
    }
    expectedSeconds += stageEstimates[stage];
  }
  const fullyCalibrated = calibratedStages === Object.keys(stageUnits).length;

  return {
    sampledPixels,
    stageUnits,
    stageEstimates,
    calibratedStages,
    fullyCalibrated,
    expectedSeconds,
    minSeconds: Math.max(
      1,
      Math.round(expectedSeconds * (fullyCalibrated ? 0.8 : 0.7)),
    ),
    maxSeconds: Math.max(
      2,
      Math.ceil(expectedSeconds * (fullyCalibrated ? 1.25 : 1.5)),
    ),
  };
}

export function updateCompressionCalibration(
  currentCalibration,
  { stageTimesMs, stageUnits },
) {
  if (!stageTimesMs || !stageUnits) return currentCalibration;

  const stageRates = { ...(currentCalibration?.stageRates || {}) };
  for (const [stage, durationMs] of Object.entries(stageTimesMs)) {
    const units = stageUnits[stage];
    if (
      Number.isFinite(durationMs) &&
      durationMs > 0 &&
      Number.isFinite(units) &&
      units > 0
    ) {
      stageRates[stage] = [
        ...(stageRates[stage] || []),
        durationMs / units,
      ].slice(-MAX_CALIBRATION_SAMPLES);
    }
  }

  return { stageRates };
}
