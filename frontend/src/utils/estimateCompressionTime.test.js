// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  DEFAULT_MS_PER_PIXEL_CLUSTER,
  estimateCompressionTime,
  estimateNetworkEtaSeconds,
  updateCompressionCalibration,
  updateEma,
} from "./estimateCompressionTime";

describe("compression time estimates", () => {
  it("estimates compute range from sampled pixels, K, and initialization mode", () => {
    const wuEstimate = estimateCompressionTime({
      width: 4000,
      height: 2000,
      K: 16,
      df: 0.5,
      initMode: "wu_init",
    });
    const plusEstimate = estimateCompressionTime({
      width: 4000,
      height: 2000,
      K: 16,
      df: 0.5,
      initMode: "k-means++",
    });

    expect(wuEstimate.sampledPixels).toBe(2000000);
    expect(wuEstimate.minSeconds).toBeLessThan(wuEstimate.maxSeconds);
    expect(plusEstimate.maxSeconds).toBeGreaterThan(wuEstimate.maxSeconds);
    expect(
      estimateCompressionTime({
        width: 0,
        height: 500,
        K: 16,
        df: 0.5,
        initMode: "wu_init",
      }),
    ).toBeNull();
  });

  it("smooths transfer speed with EMA without producing ETA for zero speed", () => {
    expect(updateEma(100, 200)).toBe(125);
    expect(estimateNetworkEtaSeconds(500, 100)).toBe(5);
    expect(estimateNetworkEtaSeconds(500, 0)).toBeNull();
  });

  it("updates calibration from successful compression measurements", () => {
    const firstCalibration = updateCompressionCalibration(
      {},
      {
        stageTimesMs: { kmeans: 1000, mapping: 2000 },
        stageUnits: { kmeans: 100000, mapping: 200000 },
      },
    );
    const estimate = estimateCompressionTime({
      width: 1000,
      height: 500,
      K: 20,
      df: 0.5,
      initMode: "wu_init",
      calibration: firstCalibration,
      msPerPixelCluster: DEFAULT_MS_PER_PIXEL_CLUSTER,
    });

    expect(estimate.calibratedStages).toBe(2);
    expect(estimate.fullyCalibrated).toBe(false);
    expect(estimate.stageEstimates.kmeans).toBe(25);
    expect(estimate.stageEstimates.mapping).toBe(100);
    expect(firstCalibration.stageRates.kmeans).toEqual([0.01]);
    expect(firstCalibration.stageRates.mapping).toEqual([0.01]);
    expect(
      updateCompressionCalibration(firstCalibration, {
        stageTimesMs: { kmeans: 0 },
        stageUnits: { kmeans: 100000 },
      }),
    ).toEqual(firstCalibration);
  });

  it("reuses measured phase times for the same workload", () => {
    const options = {
      width: 1200,
      height: 800,
      K: 16,
      df: 0.5,
      initMode: "wu_init",
    };
    const firstEstimate = estimateCompressionTime(options);
    const stageTimesMs = {
      decode: 100,
      nni: 200,
      init: 300,
      kmeans: 4000,
      mapping: 5000,
      metrics: 100,
      finalize: 500,
    };
    const calibration = updateCompressionCalibration(
      {},
      {
        stageTimesMs,
        stageUnits: firstEstimate.stageUnits,
      },
    );
    const calibratedEstimate = estimateCompressionTime({
      ...options,
      calibration,
    });

    expect(calibratedEstimate.fullyCalibrated).toBe(true);
    expect(calibratedEstimate.expectedSeconds).toBeCloseTo(10.2, 5);
    expect(calibratedEstimate.minSeconds).toBe(8);
    expect(calibratedEstimate.maxSeconds).toBe(13);
  });
});
