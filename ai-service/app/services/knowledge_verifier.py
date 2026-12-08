from typing import Any, Dict, List, Optional
from ..config import settings


def apply_safety_and_knowledge_checks(
    task_type: str,
    classification_result: Dict[str, Any],
    knowledge_catalog: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Cross-checks ML classifier predictions against verified knowledge-base entries
    and applies confidence + safety guardrails before returning results to farmers.
    """
    predictions = classification_result.get("predictions", [])
    threshold = settings.confidence_threshold

    if not classification_result.get("model_configured"):
        return {
            "verified": False,
            "model_configured": False,
            "is_low_confidence": True,
            "requires_expert_review": True,
            "top_prediction": None,
            "matched_knowledge": None,
            "safety_flags": [
                "IMAGE_MODEL_UNCONFIGURED",
                "DO_NOT_DIAGNOSE_WITHOUT_VERIFIED_MODEL",
                "REFER_TO_AGRICULTURAL_EXPERT",
            ],
            "advisory_action": "REFER_EXPERT_OR_CONFIGURE_MODEL",
        }

    if not predictions:
        return {
            "verified": False,
            "model_configured": True,
            "is_low_confidence": True,
            "requires_expert_review": True,
            "top_prediction": None,
            "matched_knowledge": None,
            "safety_flags": ["NO_PREDICTION_RETURNED", "REQUEST_CLEARER_PHOTO"],
            "advisory_action": "REQUEST_NEW_PHOTO",
        }

    top = predictions[0]
    confidence = float(top.get("confidence", 0.0))
    label = top.get("label")
    is_low_confidence = confidence < threshold

    matched: Optional[Dict[str, Any]] = next(
        (item for item in knowledge_catalog if item.get("model_label") == label),
        None,
    )

    safety_flags: List[str] = ["AI_ASSISTED_OUTPUT_NOT_FINAL_LAB_TEST"]
    if is_low_confidence:
        safety_flags.extend(["LOW_CONFIDENCE_BELOW_THRESHOLD", "REQUEST_CLEARER_PHOTO", "REFER_TO_AGRICULTURAL_EXPERT"])
    if not matched:
        safety_flags.extend(["UNVERIFIED_IN_LOCAL_KNOWLEDGE_BASE", "REFER_TO_AGRICULTURAL_EXPERT"])
    if task_type == "nutrient":
        safety_flags.append("IMAGE_CANNOT_CONFIRM_SOIL_NUTRIENT_LEVELS")
    if task_type in ("disease", "pest"):
        safety_flags.append("NO_PESTICIDE_PRESCRIPTION_WITHOUT_LABEL_OR_EXPERT")

    return {
        "verified": bool(matched) and not is_low_confidence,
        "model_configured": True,
        "is_low_confidence": is_low_confidence,
        "requires_expert_review": is_low_confidence or (matched is None),
        "top_prediction": top,
        "all_predictions": predictions,
        "matched_knowledge": matched,
        "safety_flags": safety_flags,
        "advisory_action": (
            "SHOW_VERIFIED_REPORT"
            if (matched and not is_low_confidence)
            else "REQUEST_NEW_PHOTO_AND_EXPERT_REVIEW"
        ),
    }
