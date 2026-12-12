from typing import List, Optional, Tuple
from pydantic import BaseModel, Field

from app.agents.gemini_client import call_gemini_structured
from app.agents.schemas import (
    ClassificationAgentOutput,
    PriorityAgentOutput,
    ReportingAgentOutput,
)


class _PriorityLLM(BaseModel):
    recommended_priority: str
    reason: str
    extracted_evidence: List[str] = Field(default_factory=list)
    missing_information: List[str] = Field(default_factory=list)
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)


PRIORITY_RANK = {"Unassessed": 0, "Low": 1, "Medium": 2, "High": 3, "Critical": 4}

SYSTEM_PROMPT = """You are Agent 3 (Priority Assistant) of ResQVoice AI.
Recommend an operational priority (Critical, High, Medium, Low, or Unassessed) based ONLY on reported evidence.
Never treat your recommendation as an authoritative emergency diagnosis or final triage decision.
Clearly state evidence, risk indicators, missing information, and give a calibrated confidence (0.0-1.0)."""


def evaluate_deterministic_rules(
    description: str,
    category: str,
    reporter_severity: str,
    is_sos: bool,
    location_valid: bool,
) -> tuple[Optional[str], List[str]]:
    text = (description or "").lower()
    rules: List[str] = []
    floor_priority: Optional[str] = None

    if is_sos:
        rules.append("RULE_SOS_BEACON: Citizen triggered SOS distress mode (minimum High floor pending human review).")
        floor_priority = "High"

    critical_keywords = [
        "trapped", "unconscious", "not breathing", "collapse", "collapsed",
        "fire spreading", "explosion", "gas leak", "submerged", "drowning",
        "mass casualty", "multiple injured", "बुड", "अडक", "फंसे", "आग", "ढह", "कोसळ"
    ]
    if any(kw in text for kw in critical_keywords):
        rules.append("RULE_LIFE_SAFETY_KEYWORD: High-risk life-safety indicator mentioned in report.")
        floor_priority = "Critical"

    if category in ("Building Collapse", "Fire", "Medical Emergency") and reporter_severity == "Critical":
        rules.append("RULE_SEVERE_CATEGORY_MATCH: High-impact category combined with Critical reporter severity.")
        floor_priority = "Critical"

    if not location_valid:
        rules.append("RULE_LOCATION_INCOMPLETE: Missing verified GPS coordinates; operator verification needed.")

    return floor_priority, rules


def run_priority_agent(
    description: str,
    category: str,
    reporter_severity: str,
    is_sos: bool,
    location_valid: bool,
    reporting_output: ReportingAgentOutput,
    classification_output: ClassificationAgentOutput,
) -> PriorityAgentOutput:
    floor_priority, rules = evaluate_deterministic_rules(
        description=description,
        category=category,
        reporter_severity=reporter_severity,
        is_sos=is_sos,
        location_valid=location_valid,
    )

    if reporting_output.status != "completed" or classification_output.status != "completed":
        err = reporting_output.error_message or classification_output.error_message
        status = reporting_output.status if reporting_output.status != "completed" else classification_output.status
        return PriorityAgentOutput(
            status=status,
            recommended_priority="Unassessed",
            deterministic_rules_triggered=rules,
            error_message=err,
        )

    prompt = (
        f"Reporter-indicated severity (subjective): {reporter_severity}\n"
        f"SOS Flag: {is_sos}\n"
        f"Location valid coordinates present: {location_valid}\n"
        f"Detected category: {classification_output.detected_category}\n"
        f"Hazards: {classification_output.visible_hazards}\n"
        f"People affected: {classification_output.people_affected}\n"
        f"Summary: {classification_output.concise_description}\n"
        f"Deterministic safety rules triggered: {rules}\n"
    )
    res = call_gemini_structured(
        contents=[prompt],
        response_schema=_PriorityLLM,
        system_instruction=SYSTEM_PROMPT,
    )
    if not res.ok:
        return PriorityAgentOutput(
            status=res.status,
            recommended_priority="Unassessed",
            deterministic_rules_triggered=rules,
            error_message=res.error,
        )

    data: _PriorityLLM = res.data
    rec = data.recommended_priority if data.recommended_priority in PRIORITY_RANK else "Unassessed"
    reason = data.reason
    if floor_priority and PRIORITY_RANK[floor_priority] > PRIORITY_RANK.get(rec, 0):
        rec = floor_priority
        reason = f"{reason} (Escalated to {floor_priority} by deterministic safety rules.)"

    combined_missing = list(
        dict.fromkeys(reporting_output.missing_information + data.missing_information)
    )
    return PriorityAgentOutput(
        status="completed",
        recommended_priority=rec,
        reason=reason,
        extracted_evidence=data.extracted_evidence,
        missing_information=combined_missing,
        confidence=data.confidence,
        deterministic_rules_triggered=rules,
    )
