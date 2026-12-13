from fastapi import APIRouter, HTTPException, status
from app.models.request_models import CodeAnalysisRequest, AnalysisResponse
from app.services.llm_service import analyze_code_with_llm

router = APIRouter(tags=["Analysis"])

@router.post("/analyze", response_model=AnalysisResponse)
@router.post("/api/analyze", response_model=AnalysisResponse)
@router.post("/api/v1/analyze", response_model=AnalysisResponse)
async def analyze_code(payload: CodeAnalysisRequest):
    try:
        snippet = payload.get_code().strip()
        if not snippet:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Code snippet cannot be empty.")
        result = analyze_code_with_llm(
            code_snippet=snippet,
            language=payload.language or "Auto",
            project_context=payload.project_name or "Untitled Project",
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis failed: {str(e)}"
        )
