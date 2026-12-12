from dataclasses import dataclass
from typing import Any, List, Optional, Type, TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel

from app.config.settings import get_settings
from app.utils.logging import logger


T = TypeVar("T", bound=BaseModel)


@dataclass
class GeminiCallResult:
    ok: bool
    status: str  # completed | unavailable | error
    data: Optional[Any] = None
    text: Optional[str] = None
    model_name: Optional[str] = None
    error: Optional[str] = None


def get_gemini_client() -> Optional[genai.Client]:
    settings = get_settings()
    if not settings.is_gemini_configured:
        return None
    return genai.Client(api_key=settings.GEMINI_API_KEY.strip())


def call_gemini_structured(
    contents: List[Any],
    response_schema: Type[T],
    system_instruction: str,
    temperature: float = 0.1,
) -> GeminiCallResult:
    settings = get_settings()
    if not settings.is_gemini_configured:
        return GeminiCallResult(
            ok=False,
            status="unavailable",
            error="GEMINI_API_KEY is not configured on the server.",
        )

    client = get_gemini_client()
    if client is None:
        return GeminiCallResult(
            ok=False,
            status="unavailable",
            error="Gemini client could not be initialized.",
        )

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=temperature,
                response_mime_type="application/json",
                response_schema=response_schema,
            ),
        )
        raw_text = response.text or ""
        parsed = response_schema.model_validate_json(raw_text)
        return GeminiCallResult(
            ok=True,
            status="completed",
            data=parsed,
            text=raw_text,
            model_name=settings.GEMINI_MODEL,
        )
    except Exception as exc:
        logger.warning("Gemini structured call failed: %s", exc)
        return GeminiCallResult(
            ok=False,
            status="error",
            model_name=settings.GEMINI_MODEL,
            error=f"Gemini API error: {exc}",
        )


def call_gemini_text(
    contents: List[Any],
    system_instruction: str,
    temperature: float = 0.3,
) -> GeminiCallResult:
    settings = get_settings()
    if not settings.is_gemini_configured:
        return GeminiCallResult(
            ok=False,
            status="unavailable",
            error="GEMINI_API_KEY is not configured on the server.",
        )

    client = get_gemini_client()
    if client is None:
        return GeminiCallResult(
            ok=False,
            status="unavailable",
            error="Gemini client could not be initialized.",
        )

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=temperature,
            ),
        )
        return GeminiCallResult(
            ok=True,
            status="completed",
            text=(response.text or "").strip(),
            model_name=settings.GEMINI_MODEL,
        )
    except Exception as exc:
        logger.warning("Gemini text call failed: %s", exc)
        return GeminiCallResult(
            ok=False,
            status="error",
            model_name=settings.GEMINI_MODEL,
            error=f"Gemini API error: {exc}",
        )
