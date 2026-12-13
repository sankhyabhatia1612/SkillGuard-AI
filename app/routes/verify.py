from fastapi import APIRouter, HTTPException, status
from app.models.request_models import VerifyRequest, VerifyResponse
from app.services.llm_service import verify_answer_with_llm

router = APIRouter(tags=["Verification"])

@router.post("/verify", response_model=VerifyResponse)
@router.post("/api/verify", response_model=VerifyResponse)
@router.post("/api/v1/verify", response_model=VerifyResponse)
async def verify_developer(payload: VerifyRequest):
    try:
        return verify_answer_with_llm(
            question=payload.question,
            answer=payload.answer,
            issue_context=payload.issue_context or ""
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Verification failed: {str(e)}"
        )