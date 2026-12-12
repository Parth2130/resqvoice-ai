from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal, get_db
from app.database.models import Notification, User
from app.middleware.authentication import decode_token_to_user, get_current_user
from app.services.notification_service import ws_manager


router = APIRouter(tags=["Notifications"])


@router.get("/api/notifications")
def list_my_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(40)
        .all()
    )
    unread = sum(1 for r in rows if not r.is_read)
    return {
        "unread_count": unread,
        "items": [
            {
                "id": r.id,
                "incident_id": r.incident_id,
                "event_type": r.event_type,
                "title": r.title,
                "message": r.message,
                "is_read": r.is_read,
                "created_at": r.created_at,
            }
            for r in rows
        ],
    }


@router.patch("/api/notifications/{notif_id}/read")
def mark_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(Notification)
        .filter(Notification.id == notif_id, Notification.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Notification not found.")
    row.is_read = True
    db.commit()
    return {"status": "read"}


@router.post("/api/notifications/read-all")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id, Notification.is_read.is_(False)
    ).update({"is_read": True})
    db.commit()
    return {"status": "all_read"}


@router.websocket("/ws/notifications")
async def notifications_ws(websocket: WebSocket, token: str = Query(...)):
    db = SessionLocal()
    try:
        user = decode_token_to_user(token, db)
    finally:
        db.close()

    if not user or not user.is_active:
        await websocket.close(code=4401)
        return

    await ws_manager.connect_user(websocket, user.id, user.role)
    try:
        await websocket.send_json({"type": "connected", "user_id": user.id, "role": user.role})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, user.id, user.role)


@router.websocket("/ws/map")
async def public_map_ws(websocket: WebSocket):
    await ws_manager.connect_public_map(websocket)
    try:
        await websocket.send_json({"type": "map_connected"})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
