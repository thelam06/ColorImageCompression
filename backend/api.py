import asyncio
import base64
import hashlib
import io
import json
import logging
import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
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
logger = logging.getLogger(__name__)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/compress", response_model=None)
async def compress_uploaded_image(
    request: Request,
    image: UploadFile = File(...),
    K: int = Form(...),
    df: float = Form(...),
    init_mode: str = Form(...),
) -> dict | StreamingResponse:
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
        if "text/event-stream" not in request.headers.get("accept", ""):
            with tempfile.TemporaryDirectory(
                prefix="color-compression-"
            ) as directory:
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
                encoded_image = base64.b64encode(
                    output_path.read_bytes()
                ).decode("ascii")

            return {
                **metrics,
                "image_fingerprint": hashlib.sha256(image_bytes).hexdigest(),
                "compressed_url": f"data:{mime_type};base64,{encoded_image}",
            }

        async def event_stream():
            loop = asyncio.get_running_loop()
            progress_queue = asyncio.Queue()

            def report_progress(event: dict) -> None:
                loop.call_soon_threadsafe(progress_queue.put_nowait, event)

            def encode_event(name: str, data: dict) -> str:
                return (
                    f"event: {name}\n"
                    f"data: {json.dumps(data, separators=(',', ':'))}\n\n"
                )

            with tempfile.TemporaryDirectory(
                prefix="color-compression-"
            ) as directory:
                input_path = Path(directory) / f"input{extension}"
                output_path = Path(directory) / f"compressed{extension}"
                try:
                    input_path.write_bytes(image_bytes)
                except OSError:
                    logger.exception("Could not stage uploaded image for compression.")
                    yield encode_event(
                        "error",
                        {
                            "code": "server",
                            "message": "Dịch vụ không thể chuẩn bị ảnh để xử lý.",
                        },
                    )
                    return
                compression_task = asyncio.create_task(
                    asyncio.to_thread(
                        compress_image,
                        input_path=str(input_path),
                        output_path=str(output_path),
                        K=K,
                        df=df,
                        fmt=image_format,
                        init_mode=init_mode,
                        include_chart_data=True,
                        progress_callback=report_progress,
                    )
                )

                try:
                    while not compression_task.done() or not progress_queue.empty():
                        if not progress_queue.empty():
                            progress_event = progress_queue.get_nowait()
                            yield encode_event("phase", progress_event)
                            continue

                        try:
                            progress_event = await asyncio.wait_for(
                                progress_queue.get(), timeout=0.5
                            )
                        except asyncio.TimeoutError:
                            if compression_task.done():
                                break
                            yield ": keep-alive\n\n"
                        else:
                            yield encode_event("phase", progress_event)

                    try:
                        metrics = await compression_task
                    except Exception:
                        logger.exception("Image compression failed.")
                        yield encode_event(
                            "error",
                            {
                                "code": "server",
                                "message": "Dịch vụ gặp lỗi khi xử lý ảnh.",
                            },
                        )
                        return

                    try:
                        encoded_image = base64.b64encode(
                            output_path.read_bytes()
                        ).decode("ascii")
                        result = {
                            **metrics,
                            "image_fingerprint": hashlib.sha256(
                                image_bytes
                            ).hexdigest(),
                            "compressed_url": (
                                f"data:{mime_type};base64,{encoded_image}"
                            ),
                        }
                        result_event = encode_event("result", result)
                    except Exception:
                        logger.exception("Could not build compression response.")
                        yield encode_event(
                            "error",
                            {
                                "code": "server",
                                "message": "Dịch vụ không thể tạo phản hồi ảnh nén.",
                            },
                        )
                        return
                    yield encode_event(
                        "phase",
                        {
                            "phase": "download",
                            "total_bytes": len(result_event.encode("utf-8")),
                        },
                    )
                    yield result_event
                except asyncio.CancelledError:
                    if not compression_task.done():
                        try:
                            await asyncio.shield(compression_task)
                        except Exception:
                            logger.exception(
                                "Image compression failed after client disconnect."
                            )
                    raise

        return StreamingResponse(
            event_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "X-Accel-Buffering": "no",
            },
        )
    finally:
        await image.close()
