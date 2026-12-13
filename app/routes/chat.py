from fastapi import APIRouter, HTTPException, status
from app.models.request_models import MentorChatRequest, MentorChatResponse
from app.services.llm_service import mentor_chat_with_llm

router = APIRouter(tags=["AI Mentor Chat"])

@router.post("/chat", response_model=MentorChatResponse)
@router.post("/api/chat", response_model=MentorChatResponse)
async def chat_with_mentor(payload: MentorChatRequest):
    if not payload.message or not payload.message.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Message cannot be empty.")
    try:
        reply = mentor_chat_with_llm(
            message=payload.message.strip(),
            code=payload.code or "",
            language=payload.language or "Python",
            project_name=payload.project_name or "Untitled Project",
            issues_summary=payload.issues_summary or "",
            chat_history=[m.model_dump() for m in (payload.chat_history or [])]
        )
        return MentorChatResponse(reply=reply)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
