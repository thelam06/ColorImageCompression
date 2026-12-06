import numpy as np
from sklearn.cluster import KMeans

def fit_kmeans_sklearn(X: np.ndarray, K: int, max_iter: int = 30, random_state: int = 42) -> np.ndarray:
    "Chạy K-means trên dữ liệu RGB (N, 3) và trả về bảng màu gồm K tâm cụm."
    model = KMeans(
        n_clusters=K,
        init="k-means++",
        n_init=5,
        max_iter=max_iter,
        random_state=random_state,
    )
    model.fit(X.astype(np.float64))
    return model.cluster_centers_