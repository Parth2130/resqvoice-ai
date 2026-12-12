from typing import List
from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import User
from app.middleware.authorization import require_roles
from app.routes.assignments import list_assignments, serialize_assignment, update_assignment_status
from app.schemas.assignment import (
    AssignmentAcceptRequest,
    AssignmentDeclineRequest,
    AssignmentOut,
    AssignmentStatusUpdateRequest,
)


router = APIRouter(prefix="/api/responder", tags=["Responder Portal"])


@router.get("/assignments", response_model=List[AssignmentOut])
def responder_list_assignments(
    responder_user: User = Depends(require_roles("RESPONDER")),
    db: Session = Depends(get_db),
):
    return list_assignments(current_user=responder_user, db=db)


@router.post("/assignments/{assignment_id}/accept", response_model=AssignmentOut)
async def responder_accept_assignment(
    assignment_id: int,
    payload: AssignmentAcceptRequest,
    request: Request,
    responder_user: User = Depends(require_roles("RESPONDER")),
    db: Session = Depends(get_db),
):
    return await update_assignment_status(
        assignment_id=assignment_id,
        payload=AssignmentStatusUpdateRequest(
            status="Accepted",
            progress_note=payload.progress_note or "Assignment accepted by responder.",
        ),
        request=request,
        responder_user=responder_user,
        db=db,
    )


@router.post("/assignments/{assignment_id}/decline", response_model=AssignmentOut)
async def responder_decline_assignment(
    assignment_id: int,
    payload: AssignmentDeclineRequest,
    request: Request,
    responder_user: User = Depends(require_roles("RESPONDER")),
    db: Session = Depends(get_db),
):
    return await update_assignment_status(
        assignment_id=assignment_id,
        payload=AssignmentStatusUpdateRequest(
            status="Declined",
            decline_reason=payload.decline_reason,
        ),
        request=request,
        responder_user=responder_user,
        db=db,
    )


@router.patch("/assignments/{assignment_id}/status", response_model=AssignmentOut)
async def responder_update_status(
    assignment_id: int,
    payload: AssignmentStatusUpdateRequest,
    request: Request,
    responder_user: User = Depends(require_roles("RESPONDER")),
    db: Session = Depends(get_db),
):
    return await update_assignment_status(
        assignment_id=assignment_id,
        payload=payload,
        request=request,
        responder_user=responder_user,
        db=db,
    )
