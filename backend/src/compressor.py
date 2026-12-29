import os
import time
import numpy as np
from PIL import Image
from .kmeans_rgb import fit_kmeans_sklearn
from .metrics import evaluate_image
from .sampling import downsample_nni
from .init_methods import get_init_param

MAX_CHART_POINTS = 2000


def build_chart_data(sampled_rgb: np.ndarray, palette: np.ndarray) -> dict:
    points = sampled_rgb.reshape(-1, 3)
    if len(points) > MAX_CHART_POINTS:
        indices = np.linspace(
            0, len(points) - 1, num=MAX_CHART_POINTS, dtype=np.int64
        )
        points = points[indices]

    points_float = points.astype(np.float64)
    palette_float = palette.astype(np.float64)
    point_sq = np.sum(points_float**2, axis=1, keepdims=True)
    palette_sq = np.sum(palette_float**2, axis=1)[None, :]
    distances = np.maximum(
        point_sq + palette_sq - 2.0 * (points_float @ palette_float.T), 0.0
    )
    labels = np.argmin(distances, axis=1)

    mean = np.mean(points_float, axis=0)
    centered = points_float - mean
    covariance = centered.T @ centered / max(len(points_float), 1)
    eigenvalues, eigenvectors = np.linalg.eigh(covariance)
    order = np.argsort(eigenvalues)[::-1][:2]
    components = eigenvectors[:, order]
    top_eigenvalues = np.maximum(eigenvalues[order], 0.0)
    total_variance = max(float(np.sum(np.maximum(eigenvalues, 0.0))), 0.0)
    explained_variance = (
        top_eigenvalues / total_variance
        if total_variance > 0
        else np.zeros_like(top_eigenvalues)
    )

    return {
        "sampled_points": points.tolist(),
        "sampled_labels": labels.tolist(),
        "centroids": palette.tolist(),
        "pca_points": centered @ components,
        "pca_centroids": (palette_float - mean) @ components,
        "explained_variance_ratio": explained_variance.tolist(),
    }


def map_to_palette(img_rgb: np.ndarray, palette: np.ndarray) -> np.ndarray:
    "Ánh xạ toàn bộ pixel ảnh gốc về bảng K màu đại diện."
    h, w, c = img_rgb.shape
    pixels = img_rgb.reshape(-1, c).astype(np.float64)

    # Tính bình phương khoảng cách Euclidean tới từng màu trong bảng màu
    p_sq = np.sum(palette ** 2, axis=1)[None, :]
    px_sq = np.sum(pixels ** 2, axis=1, keepdims=True)
    dist_sq = np.maximum(px_sq + p_sq - 2.0 * (pixels @ palette.T), 0.0)
    idx = np.argmin(dist_sq, axis=1)

    out = palette[idx].reshape(h, w, c)
    return np.clip(np.round(out), 0, 255).astype(np.uint8)

def compress_image(input_path: str, output_path: str, K: int, df: float = 1.0, fmt: str = "PNG", init_mode: str = "wu_init", max_iter: int = 30, seed: int = 42, include_chart_data: bool = False, progress_callback=None) -> dict:
    "Luồng nén ảnh RGB: giảm mẫu NNI -> phân cụm K-means -> ánh xạ -> lưu & đánh giá."
    t0 = time.perf_counter()
    stage_times_ms = {}

    def run_stage(name, operation):
        if progress_callback:
            progress_callback({"phase": name, "status": "start"})
        stage_start = time.perf_counter()
        result = operation()
        elapsed_ms = (time.perf_counter() - stage_start) * 1000
        stage_times_ms[name] = elapsed_ms
        if progress_callback:
            progress_callback({
                "phase": name,
                "status": "complete",
                "elapsed_ms": elapsed_ms,
            })
        return result

    orig_rgb = run_stage(
        "decode",
        lambda: np.asarray(
            Image.open(input_path).convert("RGB"), dtype=np.uint8
        ),
    )

    sampled_rgb = run_stage(
        "nni",
        lambda: downsample_nni(orig_rgb, df=df),
    )
    X_train = sampled_rgb.reshape(-1, 3).astype(np.float64)

    init_val, n_init_val = run_stage(
        "init",
        lambda: get_init_param(
            X_train, K=K, init_mode=init_mode, seed=seed
        ),
    )

    palette = run_stage(
        "kmeans",
        lambda: fit_kmeans_sklearn(
            X_train,
            K=K,
            init=init_val,
            n_init=n_init_val,
            max_iter=max_iter,
            random_state=seed,
        ),
    )

    def map_and_save():
        comp = map_to_palette(orig_rgb, palette)
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
        Image.fromarray(comp, mode="RGB").save(output_path, format=fmt)
        return comp

    comp_rgb = run_stage("mapping", map_and_save)

    elapsed_s = time.perf_counter() - t0
    metrics = run_stage(
        "metrics",
        lambda: evaluate_image(
            orig_rgb, comp_rgb, input_path, output_path, elapsed_s
        ),
    )
    if include_chart_data:
        def build_chart_payload():
            chart_data = build_chart_data(sampled_rgb, palette)
            chart_data["pca_points"] = chart_data["pca_points"].tolist()
            chart_data["pca_centroids"] = chart_data["pca_centroids"].tolist()
            return chart_data

        metrics["chart_data"] = run_stage("finalize", build_chart_payload)
    if progress_callback:
        metrics["stage_times_ms"] = stage_times_ms
    return metrics