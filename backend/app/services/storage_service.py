import io
import uuid
from pathlib import Path
from typing import Tuple

import httpx
from fastapi import HTTPException, UploadFile, status
from PIL import Image

from app.config.settings import get_settings
from app.utils.validation import ALLOWED_AUDIO_MIME, ALLOWED_IMAGE_MIME, sanitize_filename


async def validate_and_read_image(file: UploadFile) -> Tuple[bytes, str, str]:
    settings = get_settings()
    content_type = (file.content_type or "").lower().split(";")[0].strip()
    if content_type not in ALLOWED_IMAGE_MIME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image MIME type '{content_type}'. Allowed: JPEG, PNG, WEBP.",
        )

    raw = await file.read()
    max_bytes = settings.MAX_IMAGE_SIZE_MB * 1024 * 1024
    if len(raw) == 0 or len(raw) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image '{file.filename}' must be between 1 byte and {settings.MAX_IMAGE_SIZE_MB} MB.",
        )

    try:
        img = Image.open(io.BytesIO(raw))
        img.verify()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Uploaded file '{file.filename}' is not a valid image.",
        )

    return raw, content_type, sanitize_filename(file.filename or "image.jpg")


async def validate_and_read_audio(file: UploadFile) -> Tuple[bytes, str, str]:
    settings = get_settings()
    content_type = (file.content_type or "").lower().split(";")[0].strip()
    if content_type not in ALLOWED_AUDIO_MIME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio MIME type '{content_type}'. Allowed: webm, ogg, wav, mp3, mp4/m4a.",
        )

    raw = await file.read()
    max_bytes = settings.MAX_AUDIO_SIZE_MB * 1024 * 1024
    if len(raw) == 0 or len(raw) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Audio '{file.filename}' must be between 1 byte and {settings.MAX_AUDIO_SIZE_MB} MB.",
        )

    return raw, content_type, sanitize_filename(file.filename or "voice_report.webm")


def save_media_bytes(
    raw: bytes,
    filename: str,
    mime_type: str,
    incident_code: str,
) -> Tuple[str, str]:
    settings = get_settings()
    unique_name = f"{uuid.uuid4().hex[:12]}_{filename}"
    object_path = f"{incident_code}/{unique_name}"

    if settings.is_supabase_storage_configured:
        try:
            url = (
                f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
                f"{settings.SUPABASE_STORAGE_BUCKET}/{object_path}"
            )
            headers = {
                "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                "Content-Type": mime_type,
            }
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(url, content=raw, headers=headers)
                if resp.status_code in (200, 201):
                    return "supabase", object_path
        except Exception:
            pass

    base_dir = Path(settings.UPLOAD_DIR) / incident_code
    base_dir.mkdir(parents=True, exist_ok=True)
    file_path = base_dir / unique_name
    file_path.write_bytes(raw)
    return "local", str(file_path)


def read_media_bytes(storage_provider: str, storage_path: str) -> bytes:
    settings = get_settings()
    if storage_provider == "supabase" and settings.is_supabase_storage_configured:
        url = (
            f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/authenticated/"
            f"{settings.SUPABASE_STORAGE_BUCKET}/{storage_path}"
        )
        headers = {
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
            "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        }
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(url, headers=headers)
            if resp.status_code == 200:
                return resp.content

    path = Path(storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Media file not found.")
    return path.read_bytes()
