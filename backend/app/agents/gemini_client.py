from dataclasses import dataclass
import time
from typing import Any, List, Optional, Type, TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel, ValidationError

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
    processing_time_ms: int = 0
    error: Optional[str] = None


def get_gemini_client() -> Optional[genai.Client]:
    settings = get_settings()
    if not settings.is_gemini_configured:
        return None
    return genai.Client(
        api_key=settings.GEMINI_API_KEY.strip(),
        http_options={"timeout": settings.GEMINI_TIMEOUT_SECONDS},
    )


def _classify_exception(exc: Exception) -> str:
    msg = str(exc).lower()
    if "429" in msg or "rate limit" in msg or "resource_exhausted" in msg or "quota" in msg:
        return f"Gemini API rate limit / quota exceeded: {exc}"
    if "timeout" in msg or "timed out" in msg:
        return f"Gemini API request timed out: {exc}"
    if isinstance(exc, ValidationError):
        return f"Gemini returned invalid structured JSON: {exc}"
    return f"Gemini API error: {exc}"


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

    started = time.perf_counter()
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
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        return GeminiCallResult(
            ok=True,
            status="completed",
            data=parsed,
            text=raw_text,
            model_name=settings.GEMINI_MODEL,
            processing_time_ms=elapsed_ms,
        )
    except Exception as exc:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        err_msg = _classify_exception(exc)
        logger.warning("Gemini structured call failed (%dms): %s", elapsed_ms, err_msg)
        return GeminiCallResult(
            ok=False,
            status="error",
            model_name=settings.GEMINI_MODEL,
            processing_time_ms=elapsed_ms,
            error=err_msg,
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

    started = time.perf_counter()
    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=temperature,
            ),
        )
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        return GeminiCallResult(
            ok=True,
            status="completed",
            text=(response.text or "").strip(),
            model_name=settings.GEMINI_MODEL,
            processing_time_ms=elapsed_ms,
        )
    except Exception as exc:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        err_msg = _classify_exception(exc)
        logger.warning("Gemini text call failed (%dms): %s", elapsed_ms, err_msg)
        return GeminiCallResult(
            ok=False,
            status="error",
            model_name=settings.GEMINI_MODEL,
            processing_time_ms=elapsed_ms,
            error=err_msg,
        )
