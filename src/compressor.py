import os
import time
import numpy as np
from PIL import Image
from .kmeans_rgb import fit_kmeans_sklearn
from .metrics import evaluate_image
from .sampling import downsample_nni
from .init_methods import get_init_param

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

def compress_image(input_path: str, output_path: str, K: int, df: float = 1.0, fmt: str = "PNG", init_mode: str = "wu_init", max_iter: int = 30, seed: int = 42) -> dict:
    "Luồng nén ảnh RGB: giảm mẫu NNI -> phân cụm K-means -> ánh xạ -> lưu & đánh giá."
    t0 = time.perf_counter()
    orig_rgb = np.asarray(Image.open(input_path).convert("RGB"), dtype=np.uint8)

    sampled_rgb = downsample_nni(orig_rgb, df=df)
    X_train = sampled_rgb.reshape(-1, 3).astype(np.float64)
    init_val, n_init_val = get_init_param(X_train, K=K, init_mode=init_mode, seed=seed)
    palette = fit_kmeans_sklearn(X_train, K=K, init=init_val, n_init=n_init_val, max_iter=max_iter, random_state=seed)
    comp_rgb = map_to_palette(orig_rgb, palette)

    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
    Image.fromarray(comp_rgb, mode="RGB").save(output_path, format=fmt)

    elapsed_s = time.perf_counter() - t0
    return evaluate_image(orig_rgb, comp_rgb, input_path, output_path, elapsed_s)