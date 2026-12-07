import os
import time
import numpy as np
from PIL import Image
from .kmeans_rgb import fit_kmeans_sklearn
from .metrics import evaluate_image
from .sampling import downsample_nni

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

def compress_baseline(input_path: str, output_path: str, K: int, fmt: str = "PNG") -> dict:
    "Luồng nén ảnh RGB cơ bản với K-means và lưu cùng định dạng."
    t0 = time.perf_counter()
    orig_rgb = np.asarray(Image.open(input_path).convert("RGB"), dtype=np.uint8)
    X = orig_rgb.reshape(-1, 3).astype(np.float64)

    palette = fit_kmeans_sklearn(X, K=K)
    comp_rgb = map_to_palette(orig_rgb, palette)

    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
    Image.fromarray(comp_rgb, mode="RGB").save(output_path, format=fmt)

    elapsed_s = time.perf_counter() - t0
    return evaluate_image(orig_rgb, comp_rgb, input_path, output_path, elapsed_s)

def compress_baseline_with_nni(input_path: str, output_path: str, K: int, fmt: str = "PNG", df: float = 1.0) -> dict:
    "Luồng nén ảnh RGB với K-means và NNI."
    t0 = time.perf_counter()
    orig_rgb = np.asarray(Image.open(input_path).convert("RGB"), dtype=np.uint8)
    X = orig_rgb.reshape(-1, 3).astype(np.float64)

    sampled_rgb = downsample_nni(orig_rgb, df=df)
    X_train = sampled_rgb.reshape(-1, 3).astype(np.float64)
    palette = fit_kmeans_sklearn(X_train, K=K)
    comp_rgb = map_to_palette(orig_rgb, palette)

    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
    Image.fromarray(comp_rgb, mode="RGB").save(output_path, format=fmt)

    elapsed_s = time.perf_counter() - t0
    return evaluate_image(orig_rgb, comp_rgb, input_path, output_path, elapsed_s)