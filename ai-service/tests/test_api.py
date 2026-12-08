import io
import json
from PIL import Image
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def make_test_png() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (300, 300), color=(45, 130, 50)).save(buf, format="PNG")
    return buf.getvalue()


def test_health_reports_honest_model_status():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "model_loaded" in body
    assert "llm_configured" in body


def test_unconfigured_image_model_does_not_fabricate_diagnosis():
    img_bytes = make_test_png()
    catalog = json.dumps([{"model_label": "chilli_anthracnose_fruit_rot", "name_en": "Chilli Anthracnose"}])
    res = client.post(
        "/analyze/image",
        files={"image": ("leaf.png", img_bytes, "image/png")},
        data={
            "task_type": "disease",
            "crop_name": "Dry Red Chilli",
            "crop_stage": "Fruiting",
            "symptoms": "Dark sunken spots",
            "knowledge_catalog_json": catalog,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["classification"]["model_configured"] is False
    assert body["classification"]["predictions"] == []
    assert body["verification"]["requires_expert_review"] is True
    assert body["verification"]["is_low_confidence"] is True
