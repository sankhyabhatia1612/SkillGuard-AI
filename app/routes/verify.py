from fastapi import APIRouter, HTTPException, status
from app.models.request_models import (
    VerifyRequest, VerifyResponse,
    QuizGenerationRequest, QuizGenerationResponse
)
from app.services.llm_service import verify_answer_with_llm, generate_verification_quiz

router = APIRouter(tags=["Verification"])

@router.post("/quiz", response_model=QuizGenerationResponse)
@router.post("/api/quiz", response_model=QuizGenerationResponse)
async def create_quiz(payload: QuizGenerationRequest):
    try:
        return generate_verification_quiz(
            code=payload.code,
            language=payload.language,
            issue_title=payload.issue_title,
            issue_explanation=payload.issue_explanation,
            recommended_solution=payload.recommended_solution
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(e)
        )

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
