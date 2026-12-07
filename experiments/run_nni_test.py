from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.compressor import compress_baseline_with_nni

"Chạy thuật toán kmeans + nni với dữ liệu mẫu"
print("Running K-Means with NNI...")
if __name__ == "__main__":
    sample = ROOT_DIR / "data" / "input" / "10-400x250.jpg"
    for df in [1.0, 0.5, 0.25]:
        print(f"\n--- df = {df} ---")
        for k in [8, 16, 32, 64]:
            out = ROOT_DIR / "data" / "output" / f"nni_out_df{df}_k{k}.jpg"
            metric = compress_baseline_with_nni(sample, out, K=k, fmt="JPEG", df=df)
            print(f"k={k:2d} | {metric}")