import json
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import firebase_admin
from firebase_admin import auth as firebase_auth, credentials
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.config.settings import get_settings
from app.database.connection import get_db
from app.database.models import User
from app.utils.logging import logger


security_scheme = HTTPBearer(auto_error=False)
_firebase_app = None
_firebase_init_attempted = False


def init_firebase_admin() -> bool:
    global _firebase_app, _firebase_init_attempted
    if _firebase_app is not None:
        return True
    if _firebase_init_attempted:
        return False

    _firebase_init_attempted = True
    settings = get_settings()
    if not settings.is_firebase_configured:
        return False

    try:
        if firebase_admin._apps:
            _firebase_app = firebase_admin.get_app()
            return True

        if settings.FIREBASE_CREDENTIALS_JSON.strip():
            cred_dict = json.loads(settings.FIREBASE_CREDENTIALS_JSON)
            cred = credentials.Certificate(cred_dict)
        else:
            cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH.strip())

        _firebase_app = firebase_admin.initialize_app(cred)
        logger.info("Firebase Admin SDK initialized.")
        return True
    except Exception as exc:
        logger.warning("Failed to initialize Firebase Admin SDK: %s", exc)
        return False


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: Optional[str]) -> bool:
    if not password_hash:
        return False
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def create_dev_jwt(user: User) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "mode": "dev_local",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=24)).timestamp()),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")


def decode_token_to_user(token: str, db: Session) -> Optional[User]:
    settings = get_settings()

    # 1. Try Firebase ID Token verification when configured
    if init_firebase_admin():
        try:
            decoded = firebase_auth.verify_id_token(token)
            uid = decoded.get("uid")
            email = decoded.get("email")
            user = None
            if uid:
                user = db.query(User).filter(User.firebase_uid == uid).first()
            if not user and email:
                user = db.query(User).filter(User.email == email.lower()).first()
                if user and uid and not user.firebase_uid:
                    user.firebase_uid = uid
                    db.commit()
            if not user and email:
                # Auto-provision CITIZEN record on first verified Firebase login
                user = User(
                    firebase_uid=uid,
                    email=email.lower(),
                    full_name=decoded.get("name") or email.split("@")[0],
                    role="CITIZEN",
                    preferred_language="en",
                )
                db.add(user)
                db.commit()
                db.refresh(user)
            return user
        except Exception:
            # Fall through to dev JWT only if explicitly enabled
            pass

    # 2. Local Development JWT Fallback (non-production only)
    if settings.dev_local_auth_enabled:
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
            user_id = int(payload.get("sub"))
            user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
            return user
        except Exception:
            return None

    return None


def get_current_user(
    credentials_obj: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials_obj or not credentials_obj.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    user = decode_token_to_user(credentials_obj.credentials, db)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )
    return user


def get_optional_user(
    credentials_obj: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not credentials_obj or not credentials_obj.credentials:
        return None
    return decode_token_to_user(credentials_obj.credentials, db)
