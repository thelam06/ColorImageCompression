import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from backend.src.compressor import MAX_CHART_POINTS, build_chart_data, compress_image, map_to_palette
from backend.src.init_methods import get_init_param
from backend.src.kmeans_rgb import fit_kmeans_sklearn
from backend.src.metrics import evaluate_image
from backend.src.sampling import downsample_nni
from backend.src.wu_init_methods import wu_init


class SamplingTests(unittest.TestCase):
    def setUp(self):
        self.image = np.arange(8 * 8 * 3, dtype=np.uint8).reshape(8, 8, 3)

    def test_downsample_respects_scale_and_dimensions(self):
        self.assertEqual(downsample_nni(self.image, df=1.0).shape, (8, 8, 3))
        self.assertEqual(downsample_nni(self.image, df=0.5).shape, (4, 4, 3))
        self.assertEqual(downsample_nni(self.image, df=0.25).shape, (2, 2, 3))

    def test_downsample_rejects_out_of_range_scale(self):
        for df in (0, -0.5, 1.01):
            with self.subTest(df=df), self.assertRaises(ValueError):
                downsample_nni(self.image, df=df)


class InitializationTests(unittest.TestCase):
    def setUp(self):
        self.colors = np.array(
            [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255]],
            dtype=np.float64,
        )

    def test_wu_initialization_returns_requested_centers_deterministically(self):
        for k in (1, 2, 4, 6):
            with self.subTest(k=k):
                centers = wu_init(self.colors, k)
                self.assertEqual(centers.shape, (k, 3))
                np.testing.assert_array_equal(centers, wu_init(self.colors, k))

    def test_init_modes_return_expected_values(self):
        wu_value, wu_n_init = get_init_param(self.colors, 2, "wu_init", seed=7)
        plus_value, plus_n_init = get_init_param(self.colors, 2, "k-means++", seed=7)
        random_value, random_n_init = get_init_param(self.colors, 2, "random", seed=7)

        self.assertEqual(wu_value.shape, (2, 3))
        self.assertEqual(plus_value, "k-means++")
        self.assertEqual((wu_n_init, plus_n_init, random_n_init), (1, 1, 1))
        self.assertEqual(random_value.shape, (2, 3))
        np.testing.assert_array_equal(
            random_value, get_init_param(self.colors, 2, "random", seed=7)[0]
        )
        with self.assertRaises(ValueError):
            get_init_param(self.colors, 2, "unknown")


class KMeansTests(unittest.TestCase):
    def setUp(self):
        self.colors = np.array(
            [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255]],
            dtype=np.float64,
        )

    def test_fit_accepts_array_and_named_initializers(self):
        for init in (
            np.array([[255, 0, 0], [0, 255, 0]], dtype=np.float64),
            "k-means++",
            "random",
        ):
            with self.subTest(init=init if isinstance(init, str) else "array"):
                centers = fit_kmeans_sklearn(
                    self.colors,
                    K=2,
                    init=init,
                    n_init=1,
                    max_iter=10,
                    random_state=3,
                )
                self.assertEqual(centers.shape, (2, 3))


class MetricsAndCompressionTests(unittest.TestCase):
    def test_chart_data_is_bounded_and_contains_rgb_and_pca_coordinates(self):
        image = np.arange((MAX_CHART_POINTS + 10) * 3, dtype=np.uint8).reshape(
            MAX_CHART_POINTS + 10, 1, 3
        )
        palette = np.array([[0, 0, 0], [255, 255, 255]], dtype=np.float64)

        result = build_chart_data(image, palette)

        self.assertEqual(len(result["sampled_points"]), MAX_CHART_POINTS)
        self.assertEqual(len(result["sampled_labels"]), MAX_CHART_POINTS)
        self.assertEqual(len(result["pca_points"]), MAX_CHART_POINTS)
        self.assertEqual(len(result["centroids"]), 2)
        self.assertEqual(len(result["pca_centroids"]), 2)
        self.assertEqual(len(result["explained_variance_ratio"]), 2)

    def test_chart_data_handles_zero_variance_pixels(self):
        result = build_chart_data(
            np.zeros((1, 1, 3), dtype=np.uint8),
            np.zeros((2, 3), dtype=np.float64),
        )

        np.testing.assert_array_equal(result["pca_points"], [[0.0, 0.0]])
        np.testing.assert_array_equal(result["explained_variance_ratio"], [0.0, 0.0])

    def test_map_to_palette_assigns_nearest_color(self):
        image = np.array([[[250, 5, 0], [5, 240, 0]]], dtype=np.uint8)
        palette = np.array([[255, 0, 0], [0, 255, 0]], dtype=np.float64)

        mapped = map_to_palette(image, palette)

        np.testing.assert_array_equal(
            mapped, np.array([[[255, 0, 0], [0, 255, 0]]], dtype=np.uint8)
        )

    def test_evaluate_image_returns_expected_metrics(self):
        with tempfile.TemporaryDirectory() as directory:
            original_path = Path(directory) / "original.png"
            compressed_path = Path(directory) / "compressed.png"
            original = np.zeros((1, 1, 3), dtype=np.uint8)
            compressed = np.full((1, 1, 3), 10, dtype=np.uint8)
            Image.fromarray(original).save(original_path)
            Image.fromarray(compressed).save(compressed_path)

            result = evaluate_image(
                original, compressed, str(original_path), str(compressed_path), 0.25
            )

        self.assertEqual(result["mse"], 100.0)
        self.assertEqual(result["psnr_db"], 28.13)
        self.assertGreater(result["orig_kb"], 0)
        self.assertGreater(result["comp_kb"], 0)
        self.assertEqual(result["time_ms"], 250.0)

    def test_compress_image_writes_rgb_image_and_metrics(self):
        image = np.zeros((8, 8, 3), dtype=np.uint8)
        image[:4, :4] = [255, 0, 0]
        image[:4, 4:] = [0, 255, 0]
        image[4:, :4] = [0, 0, 255]
        image[4:, 4:] = [255, 255, 255]

        with tempfile.TemporaryDirectory() as directory:
            input_path = Path(directory) / "input.png"
            output_path = Path(directory) / "nested" / "output.png"
            Image.fromarray(image).save(input_path)

            result = compress_image(
                str(input_path),
                str(output_path),
                K=2,
                df=0.5,
                fmt="PNG",
                init_mode="wu_init",
                seed=7,
            )
            chart_result = compress_image(
                str(input_path),
                str(output_path),
                K=2,
                df=0.5,
                fmt="PNG",
                init_mode="wu_init",
                seed=7,
                include_chart_data=True,
            )
            progress = []
            compress_image(
                str(input_path),
                str(output_path),
                K=2,
                df=0.5,
                fmt="PNG",
                init_mode="wu_init",
                seed=7,
                progress_callback=progress.append,
            )

            with Image.open(output_path) as compressed:
                self.assertEqual(compressed.mode, "RGB")
                self.assertEqual(compressed.size, (8, 8))
                self.assertLessEqual(len(compressed.getcolors(256)), 2)

        self.assertEqual(
            set(result),
            {"mse", "psnr_db", "orig_kb", "comp_kb", "time_ms"},
        )
        self.assertEqual(set(chart_result), set(result) | {"chart_data"})
        self.assertEqual(
            [event["phase"] for event in progress if event["status"] == "start"],
            ["decode", "nni", "init", "kmeans", "mapping", "metrics"],
        )
        self.assertTrue(
            all(
                event["elapsed_ms"] >= 0
                for event in progress
                if event["status"] == "complete"
            )
        )
        self.assertLessEqual(
            len(chart_result["chart_data"]["sampled_points"]), MAX_CHART_POINTS
        )


if __name__ == "__main__":
    unittest.main()
