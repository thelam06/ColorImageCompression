from src.compressor import compress_baseline

"Chạy thuật toán kmeans với dữ liệu mẫu"
if __name__ == "__main__":
    sample = "data/input/10-400x250.jpg"
    for k in [8, 16, 32, 64]:
        out = f"data/output/out_k{k}.jpg"
        metric = compress_baseline(sample, out, K=k, fmt="JPEG")
        print(f"k={k:2d} | {metric}")