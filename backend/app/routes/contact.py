from typing import Literal
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import ContactMessage, User
from app.middleware.authorization import require_roles


router = APIRouter(prefix="/api/contact", tags=["Public Contact"])


class ContactCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    subject: str = Field(min_length=3, max_length=200)
    message_type: Literal["inquiry", "feedback", "technical", "partnership"] = "inquiry"
    message: str = Field(min_length=10, max_length=2000)


@router.post("", status_code=status.HTTP_201_CREATED)
def submit_contact_message(payload: ContactCreateRequest, db: Session = Depends(get_db)):
    row = ContactMessage(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "status": "received",
        "message": "Thank you for contacting ResQVoice AI. Your message has been recorded.",
    }


@router.get("")
def list_contact_messages(
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    rows = db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).limit(50).all()
    return [
        {
            "id": r.id,
            "full_name": r.full_name,
            "email": r.email,
            "subject": r.subject,
            "message_type": r.message_type,
            "message": r.message,
            "created_at": r.created_at,
        }
        for r in rows
    ]
