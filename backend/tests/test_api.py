import asyncio
import base64
import hashlib
import io
import json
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

    @staticmethod
    def parse_sse(response_text):
        events = []
        for block in response_text.split("\n\n"):
            lines = block.splitlines()
            name = next(
                (line.removeprefix("event: ").strip() for line in lines if line.startswith("event:")),
                None,
            )
            data = next(
                (line.removeprefix("data: ") for line in lines if line.startswith("data:")),
                None,
            )
            if name and data:
                events.append((name, json.loads(data)))
        return events

    def test_health_endpoint(self):
        response = self.request("GET", "/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_upload_compresses_image_and_returns_metrics_and_preview(self):
        image_bytes = self.make_jpeg()
        response = self.request(
            "POST",
            "/api/compress",
            headers={"accept": "text/event-stream"},
            files={"image": ("sample.jpg", image_bytes, "image/jpeg")},
            data={"K": "8", "df": "0.5", "init_mode": "wu_init"},
        )

        self.assertEqual(response.status_code, 200, response.text)
        events = self.parse_sse(response.text)
        phases = [
            data["phase"]
            for name, data in events
            if name == "phase"
            and data["phase"] != "download"
            and data["status"] == "start"
        ]
        self.assertEqual(
            phases,
            ["decode", "nni", "init", "kmeans", "mapping", "metrics", "finalize"],
        )
        completed_stages = [
            data
            for name, data in events
            if name == "phase" and data.get("status") == "complete"
        ]
        self.assertEqual(
            {event["phase"] for event in completed_stages},
            set(phases),
        )
        self.assertTrue(all(event["elapsed_ms"] >= 0 for event in completed_stages))
        self.assertTrue(
            any(name == "phase" and data["phase"] == "download" for name, data in events)
        )
        result = next(data for name, data in events if name == "result")
        self.assertEqual(
            set(result),
            {
                "mse",
                "psnr_db",
                "orig_kb",
                "comp_kb",
                "time_ms",
                "chart_data",
                "image_fingerprint",
                "compressed_url",
                "stage_times_ms",
            },
        )
        self.assertEqual(
            set(result["stage_times_ms"]),
            set(phases),
        )
        self.assertTrue(result["compressed_url"].startswith("data:image/jpeg;base64,"))
        self.assertEqual(
            result["image_fingerprint"], hashlib.sha256(image_bytes).hexdigest()
        )
        chart_data = result["chart_data"]
        self.assertLessEqual(len(chart_data["sampled_points"]), 2000)
        self.assertEqual(
            len(chart_data["sampled_points"]), len(chart_data["sampled_labels"])
        )
        self.assertEqual(len(chart_data["centroids"][0]), 3)
        self.assertEqual(len(chart_data["pca_points"][0]), 2)

        image_data = base64.b64decode(result["compressed_url"].split(",", 1)[1])
        with Image.open(io.BytesIO(image_data)) as compressed:
            self.assertEqual(compressed.mode, "RGB")
            self.assertEqual(compressed.size, (32, 32))

    def test_compress_keeps_json_response_for_legacy_clients(self):
        response = self.request(
            "POST",
            "/api/compress",
            files={"image": ("sample.jpg", self.make_jpeg(), "image/jpeg")},
            data={"K": "8", "df": "0.5", "init_mode": "wu_init"},
        )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.headers["content-type"].startswith("application/json"))
        self.assertIn("compressed_url", response.json())
        self.assertIn("chart_data", response.json())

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
