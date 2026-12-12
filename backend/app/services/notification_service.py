from collections import defaultdict
from typing import Dict, List, Optional, Set

from fastapi import WebSocket
from firebase_admin import messaging
from sqlalchemy.orm import Session

from app.database.models import Notification, User
from app.middleware.authentication import init_firebase_admin
from app.utils.logging import logger


class ConnectionManager:
    def __init__(self) -> None:
        self._user_sockets: Dict[int, Set[WebSocket]] = defaultdict(set)
        self._role_sockets: Dict[str, Set[WebSocket]] = defaultdict(set)
        self._public_map_sockets: Set[WebSocket] = set()

    async def connect_user(self, websocket: WebSocket, user_id: int, role: str) -> None:
        await websocket.accept()
        self._user_sockets[user_id].add(websocket)
        self._role_sockets[role].add(websocket)

    async def connect_public_map(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self._public_map_sockets.add(websocket)

    def disconnect(self, websocket: WebSocket, user_id: Optional[int] = None, role: Optional[str] = None) -> None:
        if user_id is not None and websocket in self._user_sockets.get(user_id, set()):
            self._user_sockets[user_id].discard(websocket)
        if role is not None and websocket in self._role_sockets.get(role, set()):
            self._role_sockets[role].discard(websocket)
        self._public_map_sockets.discard(websocket)

    async def send_to_user(self, user_id: int, payload: dict) -> None:
        dead = []
        for ws in list(self._user_sockets.get(user_id, set())):
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self._user_sockets[user_id].discard(ws)

    async def send_to_role(self, role: str, payload: dict) -> None:
        dead = []
        for ws in list(self._role_sockets.get(role, set())):
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self._role_sockets[role].discard(ws)

    async def broadcast_public_map(self, payload: dict) -> None:
        dead = []
        for ws in list(self._public_map_sockets):
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self._public_map_sockets.discard(ws)


ws_manager = ConnectionManager()


def send_fcm_push(user: User, title: str, body: str, data: Optional[dict] = None) -> bool:
    if not user.fcm_token:
        return False
    if not init_firebase_admin():
        return False
    try:
        msg = messaging.Message(
            notification=messaging.Notification(title=title, body=body),
            data={str(k): str(v) for k, v in (data or {}).items()},
            token=user.fcm_token,
        )
        messaging.send(msg)
        return True
    except Exception as exc:
        logger.warning("FCM push failed for user %s: %s", user.id, exc)
        return False


async def notify_users(
    db: Session,
    users: List[User],
    event_type: str,
    title: str,
    message: str,
    incident_id: Optional[int] = None,
    extra_payload: Optional[dict] = None,
) -> None:
    seen_ids = set()
    for user in users:
        if user.id in seen_ids:
            continue
        seen_ids.add(user.id)

        notif = Notification(
            user_id=user.id,
            incident_id=incident_id,
            event_type=event_type,
            title=title,
            message=message,
        )
        db.add(notif)
        db.flush()

        ws_payload = {
            "type": "notification",
            "id": notif.id,
            "event_type": event_type,
            "title": title,
            "message": message,
            "incident_id": incident_id,
            "created_at": notif.created_at.isoformat() if notif.created_at else None,
            **(extra_payload or {}),
        }
        await ws_manager.send_to_user(user.id, ws_payload)
        send_fcm_push(user, title, message, {"event_type": event_type, "incident_id": incident_id or ""})
