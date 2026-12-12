from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=150)
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)
    confirm_password: Optional[str] = Field(default=None, min_length=6, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=30)
    preferred_language: Literal["en", "hi", "mr"] = "en"
    role: Literal["CITIZEN", "RESPONDER"] = "CITIZEN"
    # Responder onboarding fields (admin verification still required for operational access)
    organization: Optional[str] = Field(default=None, max_length=150)
    responder_id: Optional[str] = Field(default=None, max_length=50)
    badge_number: Optional[str] = Field(default=None, max_length=50)
    unit_name: Optional[str] = Field(default=None, max_length=150)
    specialization: Optional[str] = Field(default=None, max_length=100)
    station_name: Optional[str] = Field(default=None, max_length=150)
    city: Optional[str] = Field(default="Pune", max_length=100)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    reset_token: str = Field(min_length=10)
    new_password: str = Field(min_length=6, max_length=128)
    confirm_password: str = Field(min_length=6, max_length=128)


class FirebaseSyncRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    preferred_language: Literal["en", "hi", "mr"] = "en"


class FCMTokenRequest(BaseModel):
    fcm_token: str = Field(min_length=10, max_length=512)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    phone: Optional[str] = None
    role: str
    preferred_language: str
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    auth_mode: str
    user: UserOut
