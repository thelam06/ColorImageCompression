import asyncio
import base64
import io
import unittest

import httpx
from PIL import Image

from backend.api import app


class CompressionApiTests(unittest.TestCase):
    def request(self, method, path, **kwargs):
        return asyncio.run(self._request(method, path, **kwargs))

    async def _request(self, method, path, **kwargs):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(
            transport=transport,
            base_url="http://testserver",
        ) as client:
            return await client.request(method, path, **kwargs)

    @staticmethod
    def make_jpeg() -> bytes:
        image = Image.new("RGB", (32, 32))
        image.putdata(
            [
                (x * 8, y * 8, (x + y) * 4)
                for y in range(32)
                for x in range(32)
            ]
        )
        output = io.BytesIO()
        image.save(output, format="JPEG")
        return output.getvalue()

    def test_health_endpoint(self):
        response = self.request("GET", "/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_upload_compresses_image_and_returns_metrics_and_preview(self):
        response = self.request(
            "POST",
            "/api/compress",
            files={"image": ("sample.jpg", self.make_jpeg(), "image/jpeg")},
            data={"K": "8", "df": "0.5", "init_mode": "wu_init"},
        )

        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(
            set(result),
            {"mse", "psnr_db", "orig_kb", "comp_kb", "time_ms", "compressed_url"},
        )
        self.assertTrue(result["compressed_url"].startswith("data:image/jpeg;base64,"))

        image_data = base64.b64decode(result["compressed_url"].split(",", 1)[1])
        with Image.open(io.BytesIO(image_data)) as compressed:
            self.assertEqual(compressed.mode, "RGB")
            self.assertEqual(compressed.size, (32, 32))

    def test_rejects_non_image_upload(self):
        response = self.request(
            "POST",
            "/api/compress",
            files={"image": ("sample.txt", b"not an image", "text/plain")},
            data={"K": "8", "df": "0.5", "init_mode": "wu_init"},
        )

        self.assertEqual(response.status_code, 415)

    def test_rejects_invalid_compression_options(self):
        image = ("sample.jpg", self.make_jpeg(), "image/jpeg")
        for data in (
            {"K": "10", "df": "0.5", "init_mode": "wu_init"},
            {"K": "8", "df": "0", "init_mode": "wu_init"},
            {"K": "8", "df": "0.5", "init_mode": "random"},
        ):
            with self.subTest(data=data):
                response = self.request(
                    "POST",
                    "/api/compress",
                    files={"image": image},
                    data=data,
                )
                self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
