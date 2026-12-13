from dataclasses import dataclass
import numpy as np

@dataclass
class _ColorBox:
    "Một hộp màu trong không gian RGB (N_box, 3)."
    points: np.ndarray

    @property
    def mean(self) -> np.ndarray:
        return np.mean(self.points, axis=0)

    @property
    def total_variance(self) -> float:
        if len(self.points) <= 1:
            return 0.0
        # Tổng phương sai theo 3 kênh R, G, B làm thước đo độ phân tán màu
        return float(np.sum(np.var(self.points, axis=0)))

def _split_box(box: _ColorBox) -> tuple[_ColorBox, _ColorBox] | None:
    "Chia hộp theo trục có biên độ/phương sai lớn nhất tại trung vị của trục đó."
    pts = box.points
    if len(pts) < 2:
        return None

    # Chọn trục có độ chênh giá trị (max - min) lớn nhất để cắt
    spans = np.ptp(pts, axis=0)
    axis = int(np.argmax(spans))
    if spans[axis] <= 0:
        return None

    sorted_pts = pts[np.argsort(pts[:, axis])]
    mid = len(sorted_pts) // 2
    if mid == 0 or mid == len(sorted_pts):
        return None

    return _ColorBox(sorted_pts[:mid]), _ColorBox(sorted_pts[mid:])

def wu_init(X: np.ndarray, K:int) -> np.ndarray:
    "Khởi tạo K tâm cụm RGB tất định theo hướng chia hộp phương sai."
    X_f = np.asarray(X, dtype=np.float64)
    if X_f.ndim != 2 or X_f.shape[1] != 3:
        raise ValueError("Dữ liệu X phải có dạng (N, 3) trên không gian RGB.")
    if K <= 0:
        raise ValueError("Số cụm K phải lớn hơn 0.")
    if len(X_f) <= K:
        centers = X_f.copy()
        if len(centers) < K:
            pad = np.repeat(centers[-1:], K - len(centers), axis=0)
            centers = np.vstack([centers, pad])
        return centers

    boxes: list[_ColorBox] = [_ColorBox(X_f)]

    while len(boxes) < K:
        # Tìm hộp có phương sai lớn nhất và chia được
        candidate_idx = -1
        best_var = -1.0
        for i, b in enumerate(boxes):
            if len(b.points) >= 2 and b.total_variance > best_var:
                best_var = b.total_variance
                candidate_idx = i

        if candidate_idx == -1:
            break

        split_pair = _split_box(boxes[candidate_idx])
        if split_pair is None:
            break

        boxes.pop(candidate_idx)
        boxes.extend(split_pair)

    centers = np.array([b.mean for b in boxes], dtype=np.float64)

    # Bù đủ K tâm nếu dữ liệu quá ít màu phân biệt
    if len(centers) < K:
        extra = np.repeat(centers[-1:], K - len(centers), axis=0)
        centers = np.vstack([centers, extra])

    return centers[:K]            