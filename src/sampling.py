import numpy as np
from PIL import Image

def downsample_nni(img_rgb: np.ndarray, df: float = 1.0) -> np.ndarray:
    "Giảm mẫu ảnh RGB theo hệ số df (0 < df <= 1) bằng Nearest Neighbor Interpolation (NNI)."
    if not (0.0 < df <= 1.0):
        raise ValueError(f"Hệ số giảm mẫu df phải nằm trong khoảng (0, 1], nhận được: {df}")

    if df == 1.0:
        return np.clip(np.round(img_rgb), 0, 255).astype(np.uint8)

    h, w, _ = img_rgb.shape
    new_w = max(1, int(round(w * df)))
    new_h = max(1, int(round(h * df)))

    pil_img = Image.fromarray(np.clip(np.round(img_rgb), 0, 255).astype(np.uint8), mode="RGB")
    resized = pil_img.resize((new_w, new_h), resample=Image.Resampling.NEAREST)
    return np.asarray(resized, dtype=np.uint8)