from fastapi import APIRouter, Depends, HTTPException, Request, status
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
from app.middleware.authorization import record_audit_log
from app.schemas.user import (
    AuthResponse,
    FCMTokenRequest,
    FirebaseSyncRequest,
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
        badge = payload.badge_number or f"RQV-UNIT-{user.id:04d}"
        if db.query(Responder).filter(Responder.badge_number == badge).first():
            raise HTTPException(status_code=409, detail="Badge number already registered.")
        db.add(
            Responder(
                user_id=user.id,
                badge_number=badge,
                unit_name=payload.unit_name or f"{payload.full_name} Response Unit",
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
