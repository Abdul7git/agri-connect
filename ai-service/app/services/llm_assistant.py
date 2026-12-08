from typing import Any, Dict, List, Optional
import httpx
from ..config import settings

SYSTEM_RULES = (
    "You are an agricultural digital assistant for smallholder farmers in Andhra Pradesh, India. "
    "Use simple, respectful language. Respond in the requested language: Telugu ('te'), Hindi ('hi'), or English ('en'). "
    "NEVER invent arbitrary fertilizer dosages or unapproved chemical pesticide prescriptions. "
    "Only cite verified institutional facts provided in the context. "
    "If uncertain or symptoms sound severe, advise consulting the registered Agricultural Expert."
)


def llm_is_configured() -> bool:
    return bool(settings.gemini_api_key or settings.openai_api_key)


async def generate_grounded_reply(
    query: str,
    language: str,
    knowledge_entries: List[Dict[str, Any]],
    weather_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    if not llm_is_configured():
        return {
            "llm_configured": False,
            "provider": None,
            "reply": None,
            "message": "No external LLM API key (GEMINI_API_KEY or OPENAI_API_KEY) configured on AI microservice.",
        }

    context_snippets = "\n".join(
        f"- [{k.get('reference_code', 'KB')}] {k.get('title', '')}: {k.get('guidance', '')} "
        f"(Safety: {k.get('safety', '')}; Source: {k.get('source_authority', '')})"
        for k in knowledge_entries[:6]
    )
    weather_str = f"Current local weather context: {weather_context}" if weather_context else "No live weather attached."
    prompt = (
        f"{SYSTEM_RULES}\n"
        f"Target language code: {language}\n"
        f"Verified Agricultural Knowledge Context:\n{context_snippets or 'None matched directly'}\n"
        f"{weather_str}\n\n"
        f"Farmer Question: {query}"
    )

    if settings.gemini_api_key:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
        )
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                url,
                json={"contents": [{"parts": [{"text": prompt}]}]},
            )
            resp.raise_for_status()
            data = resp.json()
            text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            return {"llm_configured": True, "provider": "gemini", "reply": text}

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.openai_api_key}"},
            json={
                "model": settings.openai_model,
                "messages": [
                    {"role": "system", "content": SYSTEM_RULES},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        text = data["choices"][0]["message"]["content"]
        return {"llm_configured": True, "provider": "openai", "reply": text}
