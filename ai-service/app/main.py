import json
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from .config import settings
from .services.classifier import classifier
from .services.knowledge_verifier import apply_safety_and_knowledge_checks
from .services.llm_assistant import generate_grounded_reply, llm_is_configured

app = FastAPI(
    title="AgriConnect AI Digital Farming Microservice",
    version="1.0.0",
    description="Dedicated PyTorch Vision + Safety Knowledge Verifier + Multilingual LLM Service",
)


class ChatRequest(BaseModel):
    query: str
    language: str = "te"
    knowledge_entries: List[Dict[str, Any]] = []
    weather_context: Optional[Dict[str, Any]] = None


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "agriconnect-ai-microservice",
        "model_loaded": classifier.is_configured,
        "model_version": classifier.model_version,
        "llm_configured": llm_is_configured(),
        "confidence_threshold": settings.confidence_threshold,
    }


@app.post("/analyze/image")
async def analyze_image(
    image: UploadFile = File(...),
    task_type: str = Form("disease"),
    crop_name: str = Form(""),
    crop_stage: str = Form(""),
    symptoms: str = Form(""),
    knowledge_catalog_json: str = Form("[]"),
) -> Dict[str, Any]:
    if task_type not in ("disease", "pest", "nutrient"):
        raise HTTPException(status_code=400, detail="task_type must be disease, pest, or nutrient")

    raw = await image.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded image is empty")

    try:
        knowledge_catalog = json.loads(knowledge_catalog_json)
        if not isinstance(knowledge_catalog, list):
            knowledge_catalog = []
    except json.JSONDecodeError:
        knowledge_catalog = []

    cv_result = classifier.predict(raw, top_k=3)
    safety_report = apply_safety_and_knowledge_checks(task_type, cv_result, knowledge_catalog)

    return {
        "success": True,
        "task_type": task_type,
        "crop_name": crop_name,
        "crop_stage": crop_stage,
        "symptoms_noted": symptoms,
        "classification": cv_result,
        "verification": safety_report,
    }


@app.post("/assistant/chat")
async def assistant_chat(payload: ChatRequest) -> Dict[str, Any]:
    result = await generate_grounded_reply(
        query=payload.query,
        language=payload.language,
        knowledge_entries=payload.knowledge_entries,
        weather_context=payload.weather_context,
    )
    return {"success": True, **result}
