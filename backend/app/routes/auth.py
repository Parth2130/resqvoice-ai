from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
import jwt
from sqlalchemy.orm import Session

from app.config.settings import get_settings
from app.database.connection import get_db
from app.database.models import Responder, User
from app.middleware.authentication import (
    create_dev_jwt,
    get_current_user,
    hash_password,
    init_firebase_admin,
    verify_password,
)
from app.middleware.authorization import rate_limiter, record_audit_log
from app.schemas.user import (
    AuthResponse,
    FCMTokenRequest,
    FirebaseSyncRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    UserLoginRequest,
    UserOut,
    UserRegisterRequest,
)


router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.get("/config")
def auth_config():
    settings = get_settings()
    return {
        "firebase_configured": init_firebase_admin(),
        "dev_local_auth_enabled": settings.dev_local_auth_enabled,
        "environment": settings.ENVIRONMENT,
    }


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegisterRequest, request: Request, db: Session = Depends(get_db)):
    settings = get_settings()
    if not settings.dev_local_auth_enabled:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local password registration is disabled in production. Sign in with Firebase Authentication.",
        )

    if not payload.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password is required for registration.",
        )

    if payload.confirm_password is not None and payload.password != payload.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password and confirmation password do not match.",
        )

    email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        role=payload.role,
        preferred_language=payload.preferred_language,
        is_active=True,
    )
    db.add(user)
    db.flush()

    if payload.role == "RESPONDER":
        badge = (payload.responder_id or payload.badge_number or f"RQV-UNIT-{user.id:04d}").strip()
        if db.query(Responder).filter(Responder.badge_number == badge).first():
            raise HTTPException(status_code=409, detail="Responder ID / badge number already registered.")
        org = (payload.organization or "Municipal Emergency Services").strip()
        db.add(
            Responder(
                user_id=user.id,
                badge_number=badge,
                organization=org,
                unit_name=payload.unit_name or f"{org} — {payload.full_name.strip()}",
                specialization=payload.specialization or "General Response",
                station_name=payload.station_name or "Regional Command Station",
                city=payload.city or "Pune",
                availability_status="Available",
                is_verified=False,  # Admin must verify newly registered responders
            )
        )

    record_audit_log(
        db=db,
        actor=user,
        action="USER_REGISTERED",
        target_type="user",
        target_id=str(user.id),
        details={"role": user.role, "email": user.email},
        request=request,
    )
    db.commit()
    db.refresh(user)

    token = create_dev_jwt(user)
    return AuthResponse(access_token=token, auth_mode="dev_local", user=UserOut.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLoginRequest, request: Request, db: Session = Depends(get_db)):
    settings = get_settings()
    if not settings.dev_local_auth_enabled:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local password login is disabled in production. Use Firebase Authentication.",
        )

    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(f"login:{client_ip}", 30, 60)

    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive.")

    record_audit_log(
        db=db,
        actor=user,
        action="USER_LOGIN",
        target_type="user",
        target_id=str(user.id),
        details={"auth_mode": "dev_local"},
        request=request,
    )
    db.commit()

    token = create_dev_jwt(user)
    return AuthResponse(access_token=token, auth_mode="dev_local", user=UserOut.model_validate(user))


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    settings = get_settings()
    if not settings.dev_local_auth_enabled:
        return {
            "status": "firebase_managed",
            "message": "Password reset is handled through Firebase Authentication email recovery.",
        }

    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        # Prevent account enumeration
        return {
            "status": "requested",
            "message": "If an account exists for that email, recovery instructions are ready.",
            "dev_reset_token": None,
        }

    now = datetime.now(timezone.utc)
    reset_token = jwt.encode(
        {
            "sub": str(user.id),
            "purpose": "password_reset",
            "iat": int(now.timestamp()),
            "exp": int((now + timedelta(minutes=20)).timestamp()),
        },
        settings.SECRET_KEY,
        algorithm="HS256",
    )
    record_audit_log(
        db=db,
        actor=user,
        action="PASSWORD_RESET_REQUESTED",
        target_type="user",
        target_id=str(user.id),
        request=request,
    )
    db.commit()

    return {
        "status": "requested",
        "message": "Password recovery token generated (development mode; configure SMTP/Firebase in production).",
        "dev_reset_token": reset_token if settings.ENVIRONMENT.lower() != "production" else None,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, request: Request, db: Session = Depends(get_db)):
    settings = get_settings()
    if not settings.dev_local_auth_enabled:
        raise HTTPException(
            status_code=403,
            detail="Local password reset is disabled in production; use Firebase Authentication.",
        )
    if payload.new_password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    try:
        decoded = jwt.decode(payload.reset_token, settings.SECRET_KEY, algorithms=["HS256"])
        if decoded.get("purpose") != "password_reset":
            raise HTTPException(status_code=400, detail="Invalid reset token.")
        uid = int(decoded["sub"])
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")

    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    user.password_hash = hash_password(payload.new_password)
    record_audit_log(
        db=db,
        actor=user,
        action="PASSWORD_RESET_COMPLETED",
        target_type="user",
        target_id=str(user.id),
        request=request,
    )
    db.commit()
    return {"status": "reset_complete", "message": "Password updated successfully. You may now sign in."}


@router.post("/firebase-sync", response_model=UserOut)
def firebase_sync(
    payload: FirebaseSyncRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name:
        current_user.full_name = payload.full_name.strip()
    if payload.phone:
        current_user.phone = payload.phone.strip()
    current_user.preferred_language = payload.preferred_language
    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.post("/fcm-token")
def save_fcm_token(
    payload: FCMTokenRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.fcm_token = payload.fcm_token
    db.commit()
    return {"status": "saved"}
