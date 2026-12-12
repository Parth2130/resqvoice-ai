from typing import List, Optional
import httpx

from app.agents.schemas import LocationAgentOutput
from app.config.settings import get_settings
from app.utils.logging import logger
from app.utils.validation import validate_coordinates


def run_location_agent(
    latitude: Optional[float],
    longitude: Optional[float],
    accuracy_meters: Optional[float],
    location_source: str,
    address_text: Optional[str],
    city: Optional[str] = None,
    state: Optional[str] = None,
    country: Optional[str] = None,
) -> LocationAgentOutput:
    settings = get_settings()
    is_valid, coord_error = validate_coordinates(latitude, longitude)
    missing: List[str] = []

    if not is_valid and coord_error:
        missing.append(coord_error)

    resolved_address = (address_text or "").strip() or None
    resolved_city = (city or "").strip() or None
    resolved_state = (state or "").strip() or None
    resolved_country = (country or "").strip() or None
    geocoding_status = "not_needed"

    if is_valid and not resolved_address:
        if settings.ENABLE_NOMINATIM_GEOCODING:
            try:
                with httpx.Client(timeout=4.0) as client:
                    resp = client.get(
                        "https://nominatim.openstreetmap.org/reverse",
                        params={
                            "format": "jsonv2",
                            "lat": latitude,
                            "lon": longitude,
                        },
                        headers={"User-Agent": settings.GEOCODING_USER_AGENT},
                    )
                    if resp.status_code == 200:
                        payload = resp.json()
                        resolved_address = payload.get("display_name")
                        addr = payload.get("address", {})
                        resolved_city = (
                            resolved_city
                            or addr.get("city")
                            or addr.get("town")
                            or addr.get("village")
                            or addr.get("county")
                        )
                        resolved_state = resolved_state or addr.get("state")
                        resolved_country = resolved_country or addr.get("country")
                        geocoding_status = "reverse_geocoded"
                    else:
                        geocoding_status = f"http_{resp.status_code}"
            except Exception as exc:
                logger.info("Reverse geocoding skipped/failed: %s", exc)
                geocoding_status = "unavailable"
        else:
            geocoding_status = "disabled"

    if not resolved_address:
        missing.append("Street/landmark address description is missing.")

    if is_valid and resolved_address:
        completeness = "Complete"
    elif is_valid or resolved_address:
        completeness = "Partial"
    else:
        completeness = "Missing"

    return LocationAgentOutput(
        is_coordinate_valid=is_valid,
        completeness=completeness,
        latitude=latitude if is_valid else None,
        longitude=longitude if is_valid else None,
        accuracy_meters=accuracy_meters,
        location_source=location_source if is_valid else ("manual" if resolved_address else "unknown"),
        resolved_address=resolved_address,
        city=resolved_city,
        state=resolved_state,
        country=resolved_country,
        missing_details=missing,
        geocoding_status=geocoding_status,
    )
