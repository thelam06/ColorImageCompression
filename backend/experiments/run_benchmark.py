from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.compressor import compress_image

"Chạy thuật toán kmeans + nni + wu với dữ liệu mẫu"
print("Running K-Means...")
if __name__ == "__main__":
    sample_path = ROOT_DIR / "data" / "input" / "Sample_1280px.jpg"
    k_values = [8, 16, 32, 64]
    df_values = [1.0, 0.5, 0.25]
    init_modes = ["wu_init", "k-means++", "random"]

    for df in df_values:
        for mode in init_modes:
            print(f"\n--- df={df} | init={mode} ---")
            for k in k_values:
                out_file = ROOT_DIR / "data" / "output" / f"out_df{df}_{mode}_k{k}.jpg"
                result = compress_image(input_path=str(sample_path), output_path=str(out_file), K=k, df=df, fmt="JPEG", init_mode=mode)
                print(f"k={k:2d} | {result}")