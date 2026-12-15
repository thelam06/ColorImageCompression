import os
import numpy as np

def evaluate_image(orig_rgb: np.ndarray, comp_rgb: np.ndarray, orig_path: str, comp_path: str, elapsed_s: float) -> dict:
    "Tính MSE, PSNR, dung lượng file (KB) và thời gian chạy (ms)."
    mse = float(np.mean((orig_rgb.astype(np.float64) - comp_rgb.astype(np.float64)) ** 2))
    psnr = float("inf") if mse == 0 else float(10.0 * np.log10((255 ** 2) / mse))
    orig_kb = os.path.getsize(orig_path) / 1024.0
    comp_kb = os.path.getsize(comp_path) / 1024.0

    return {
        "mse": round(mse, 4),
        "psnr_db": round(psnr, 2) if psnr != float("inf") else "INF",
        "orig_kb": round(orig_kb, 2),
        "comp_kb": round(comp_kb, 2),
        "time_ms": round(elapsed_s * 1000.0, 2)
    }