from typing import Any, List, Optional
from pydantic import BaseModel, Field

from app.agents.gemini_client import call_gemini_structured
from app.agents.schemas import ClassificationAgentOutput, ReportingAgentOutput
from app.utils.validation import ALLOWED_CATEGORIES


class _ClassificationLLM(BaseModel):
    detected_category: str
    concise_description: str
    people_affected: Optional[str] = None
    visible_hazards: List[str] = Field(default_factory=list)
    extracted_location_clues: Optional[str] = None
    key_entities: List[str] = Field(default_factory=list)
    time_indicators: Optional[str] = None


SYSTEM_PROMPT = f"""You are Agent 2 (Classification Agent) of ResQVoice AI.
Classify and extract structured emergency facts from the report and Reporting Agent output.
Allowed categories (choose exact match): {", ".join(ALLOWED_CATEGORIES)}.
Extract only facts directly supported by the report; list 'Unknown' or null when not stated. Never invent facts."""


def run_classification_agent(
    description: str,
    category_hint: str,
    reporting_output: ReportingAgentOutput,
) -> ClassificationAgentOutput:
    if reporting_output.status != "completed":
        return ClassificationAgentOutput(
            status=reporting_output.status,
            error_message=reporting_output.error_message,
        )

    prompt = (
        f"Reporter category hint: {category_hint}\n"
        f"Original description: {description}\n"
        f"Translated/Normalized summary: {reporting_output.translated_english_summary}\n"
        f"Audio transcript: {reporting_output.audio_transcript or 'None'}\n"
        f"Image observations: {reporting_output.image_observations}\n"
    )
    res = call_gemini_structured(
        contents=[prompt],
        response_schema=_ClassificationLLM,
        system_instruction=SYSTEM_PROMPT,
    )
    if not res.ok:
        return ClassificationAgentOutput(
            status=res.status,
            error_message=res.error,
        )

    data: _ClassificationLLM = res.data
    category = (
        data.detected_category
        if data.detected_category in ALLOWED_CATEGORIES
        else category_hint
    )
    return ClassificationAgentOutput(
        status="completed",
        detected_category=category,
        concise_description=data.concise_description,
        people_affected=data.people_affected,
        visible_hazards=data.visible_hazards,
        extracted_location_clues=data.extracted_location_clues,
        extracted_facts={
            "key_entities": data.key_entities,
            "time_indicators": data.time_indicators,
            "people_affected": data.people_affected,
            "location_clues": data.extracted_location_clues,
        },
    )
