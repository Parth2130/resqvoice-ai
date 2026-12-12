from typing import List, Literal
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.agents.agent_orchestrator import run_safety_assistant_chat
from app.config.settings import get_settings


router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=2, max_length=2000)
    language: Literal["en", "hi", "mr"] = "en"
    history: List[ChatHistoryItem] = Field(default_factory=list)


@router.get("/status")
def ai_status():
    settings = get_settings()
    configured = settings.is_gemini_configured
    return {
        "gemini_configured": configured,
        "model": settings.GEMINI_MODEL if configured else None,
        "agents": [
            {"id": "reporting", "name": "Reporting Agent", "status": "active" if configured else "requires_api_key"},
            {"id": "classification", "name": "Classification Agent", "status": "active" if configured else "requires_api_key"},
            {"id": "priority", "name": "Priority Assistant", "status": "active" if configured else "requires_api_key"},
            {"id": "location", "name": "Location Agent", "status": "active"},
            {"id": "resource", "name": "Resource Agent", "status": "active"},
            {"id": "coordination", "name": "Coordination Agent", "status": "active" if configured else "requires_api_key"},
        ],
    }


@router.post("/chat")
def safety_chat(payload: AIChatRequest):
    result = run_safety_assistant_chat(
        message=payload.message,
        language=payload.language,
        history=[h.model_dump() for h in payload.history],
    )
    return {
        **result,
        "safety_notice": (
            "ResQVoice AI Safety Assistant provides preparedness guidance only and cannot contact emergency services. "
            "In immediate danger, call 112 (India) directly."
        ),
    }
