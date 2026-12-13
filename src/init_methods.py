import numpy as np
from .kmeans_rgb import fit_kmeans_sklearn
from .wu_init_methods import wu_init

def get_init_param(X: np.ndarray, K: int, init_mode: str = "wu_init", seed: int = 42):
    "Chuẩn bị tham số khởi tạo (init, n_init) cho KMeans theo từng chế độ."
    X_f = np.asarray(X, dtype=np.float64)
    rng = np.random.default_rng(seed)

    if init_mode == "wu_init":
        return wu_init(X_f, K=K), 1
    if init_mode == "k-means++":
        return "k-means++", 1
    if init_mode == "random":
        if len(X_f) == 0:
            raise ValueError("Dữ liệu X rỗng, không thể khởi tạo ngẫu nhiên.")
        replace = len(X_f) < K
        idx = rng.choice(len(X_f), size=K, replace=replace)
        return X_f[idx].copy(), 1
    
    raise ValueError(f"init_mode không hợp lệ: '{init_mode}'. Chọn 'wu_init', 'k-means++' hoặc 'random'.")