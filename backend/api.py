import base64
import hashlib
import io
import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

from backend.src.compressor import compress_image

MAX_UPLOAD_BYTES = 20 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000
IMAGE_FORMATS = {
    "JPEG": (".jpg", "image/jpeg"),
    "PNG": (".png", "image/png"),
    "WEBP": (".webp", "image/webp"),
    "BMP": (".bmp", "image/bmp"),
}
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app = FastAPI(title="Color Image Compression API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/compress")
async def compress_uploaded_image(
    image: UploadFile = File(...),
    K: int = Form(...),
    df: float = Form(...),
    init_mode: str = Form(...),
) -> dict:
    try:
        image_bytes = await image.read(MAX_UPLOAD_BYTES + 1)
        if len(image_bytes) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="Ảnh vượt quá giới hạn 20 MB.")
        if K not in {8, 16, 32, 64}:
            raise HTTPException(status_code=422, detail="K phải là 8, 16, 32 hoặc 64.")
        if not 0 < df <= 1:
            raise HTTPException(status_code=422, detail="df phải nằm trong khoảng (0, 1].")
        if init_mode not in {"wu_init", "k-means++"}:
            raise HTTPException(status_code=422, detail="Phương thức khởi tạo không hợp lệ.")

        try:
            with Image.open(io.BytesIO(image_bytes)) as source:
                image_format = source.format
                width, height = source.size
                source.verify()
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as error:
            raise HTTPException(status_code=415, detail="File tải lên không phải ảnh hợp lệ.") from error

        if image_format not in IMAGE_FORMATS:
            raise HTTPException(
                status_code=415,
                detail="Chỉ hỗ trợ ảnh JPEG, PNG, WebP hoặc BMP.",
            )
        if width * height > MAX_IMAGE_PIXELS:
            raise HTTPException(
                status_code=413,
                detail="Ảnh vượt quá giới hạn 25 megapixel.",
            )

        extension, mime_type = IMAGE_FORMATS[image_format]
        with tempfile.TemporaryDirectory(prefix="color-compression-") as directory:
            input_path = Path(directory) / f"input{extension}"
            output_path = Path(directory) / f"compressed{extension}"
            input_path.write_bytes(image_bytes)
            metrics = compress_image(
                input_path=str(input_path),
                output_path=str(output_path),
                K=K,
                df=df,
                fmt=image_format,
                init_mode=init_mode,
                include_chart_data=True,
            )
            encoded_image = base64.b64encode(output_path.read_bytes()).decode("ascii")

        return {
            **metrics,
            "image_fingerprint": hashlib.sha256(image_bytes).hexdigest(),
            "compressed_url": f"data:{mime_type};base64,{encoded_image}",
        }
    finally:
        await image.close()
