from typing import List, Optional, Tuple
from google.genai import types
from pydantic import BaseModel, Field

from app.agents.gemini_client import call_gemini_structured
from app.agents.schemas import ReportingAgentOutput


class _ReportingLLM(BaseModel):
    language_detected: str = Field(description="ISO code: en, hi, or mr")
    translated_english_summary: str
    audio_transcript: Optional[str] = None
    image_observations: List[str] = Field(default_factory=list)
    missing_information: List[str] = Field(default_factory=list)
    follow_up_questions: List[str] = Field(default_factory=list)


SYSTEM_PROMPT = """You are Agent 1 (Reporting Agent) of ResQVoice AI.
Analyze citizen emergency reports in English, Hindi, or Marathi, plus any uploaded audio or images.
Rules:
1. If audio is provided, transcribe/summarize what the speaker reports accurately without fabricating words.
2. If images are provided, describe visible cues carefully, and explicitly note that an image alone does NOT confirm an active emergency or establish exact location.
3. Identify missing information critical for emergency coordination (e.g., exact landmark, injuries, trapped people, access obstructions).
4. Generate concise follow-up questions in the reporter's language or clear English.
5. Never claim emergency services have been dispatched."""


def run_reporting_agent(
    description: str,
    language: str,
    category_hint: str,
    image_parts: Optional[List[Tuple[bytes, str]]] = None,
    audio_part: Optional[Tuple[bytes, str]] = None,
) -> ReportingAgentOutput:
    contents: List[object] = [
        f"Reporter selected language: {language}\n"
        f"Reporter selected category: {category_hint}\n"
        f"Text description: {description or '(none provided)'}"
    ]

    if audio_part:
        audio_bytes, audio_mime = audio_part
        contents.append(types.Part.from_bytes(data=audio_bytes, mime_type=audio_mime))

    if image_parts:
        for img_bytes, img_mime in image_parts:
            contents.append(types.Part.from_bytes(data=img_bytes, mime_type=img_mime))

    res = call_gemini_structured(
        contents=contents,
        response_schema=_ReportingLLM,
        system_instruction=SYSTEM_PROMPT,
    )
    if not res.ok:
        return ReportingAgentOutput(
            status=res.status,
            language_detected=language,
            error_message=res.error,
        )

    data: _ReportingLLM = res.data
    return ReportingAgentOutput(
        status="completed",
        language_detected=data.language_detected or language,
        translated_english_summary=data.translated_english_summary,
        audio_transcript=data.audio_transcript,
        image_observations=data.image_observations,
        missing_information=data.missing_information,
        follow_up_questions=data.follow_up_questions,
    )
