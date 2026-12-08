import io
import json
import os
from typing import Any, Dict, List, Optional
import numpy as np
from PIL import Image, ImageStat

from .config import settings

try:
    import torch
    import torchvision.transforms as T
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    T = None
    TORCH_AVAILABLE = False


class CropImageClassifier:
    """
    Separates dedicated PyTorch CV image classification from LLM reasoning.
    Never fabricates dummy disease predictions when trained model weights are absent.
    """

    def __init__(self) -> None:
        self.model = None
        self.labels: List[str] = []
        self.model_version = "unconfigured"
        self._load_model()

    def _load_model(self) -> None:
        if not TORCH_AVAILABLE:
            return
        weights_path = settings.model_weights_path
        labels_path = settings.model_labels_path
        if os.path.isfile(weights_path) and os.path.isfile(labels_path):
            with open(labels_path, "r", encoding="utf-8") as f:
                self.labels = json.load(f)
            self.model = torch.jit.load(weights_path, map_location="cpu")
            self.model.eval()
            self.model_version = f"torch:{os.path.basename(weights_path)}"

    @property
    def is_configured(self) -> bool:
        return self.model is not None and len(self.labels) > 0

    def inspect_image_quality(self, image_bytes: bytes) -> Dict[str, Any]:
        with Image.open(io.BytesIO(image_bytes)) as img:
            rgb = img.convert("RGB")
            width, height = rgb.size
            stat = ImageStat.Stat(rgb)
            mean_brightness = float(sum(stat.mean) / 3.0)
            arr = np.asarray(rgb.resize((128, 128)), dtype=np.float32)
            gx = np.abs(arr[:, 1:, :] - arr[:, :-1, :]).mean()
            gy = np.abs(arr[1:, :, :] - arr[:-1, :, :]).mean()
            sharpness_proxy = float((gx + gy) / 2.0)

        warnings: List[str] = []
        if width < 224 or height < 224:
            warnings.append("Image resolution is low (<224px). Capture a closer photograph in daylight.")
        if mean_brightness < 35:
            warnings.append("Image appears too dark. Retake in natural daylight.")
        if sharpness_proxy < 4.0:
            warnings.append("Image appears blurry. Hold camera steady and focus on the affected leaf/part.")

        return {
            "width": width,
            "height": height,
            "mean_brightness": round(mean_brightness, 2),
            "sharpness_proxy": round(sharpness_proxy, 2),
            "quality_ok": len(warnings) == 0,
            "warnings": warnings,
        }

    def predict(self, image_bytes: bytes, top_k: int = 3) -> Dict[str, Any]:
        quality = self.inspect_image_quality(image_bytes)
        if not self.is_configured:
            return {
                "model_configured": False,
                "model_version": self.model_version,
                "image_quality": quality,
                "predictions": [],
                "message": (
                    "Trained PyTorch crop vision model weights are not configured on this server "
                    "(set MODEL_WEIGHTS_PATH & MODEL_LABELS_PATH). No simulated prediction generated."
                ),
            }

        transform = T.Compose([
            T.Resize((224, 224)),
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])
        with Image.open(io.BytesIO(image_bytes)) as img:
            tensor = transform(img.convert("RGB")).unsqueeze(0)

        with torch.no_grad():
            logits = self.model(tensor)
            probs = torch.softmax(logits, dim=1).squeeze(0)
            top_probs, top_idxs = torch.topk(probs, k=min(top_k, len(self.labels)))

        predictions = [
            {"label": self.labels[int(idx)], "confidence": round(float(prob), 4)}
            for prob, idx in zip(top_probs, top_idxs)
        ]
        return {
            "model_configured": True,
            "model_version": self.model_version,
            "image_quality": quality,
            "predictions": predictions,
        }


classifier = CropImageClassifier()
