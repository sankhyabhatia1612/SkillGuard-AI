from fastapi import APIRouter, HTTPException
from app.models.request_models import FixRequest, FixResponse
from app.services.llm_service import generate_code_fix

router = APIRouter(tags=["Fix"])


@router.post("/fix", response_model=FixResponse)
@router.post("/api/fix", response_model=FixResponse)
def fix_code(request: FixRequest):
    """
    Generates a secure, refactored, and hardened version of the source code
    with a structured diff summary and explanation of improvements.
    """
    if not request.code.strip():
        raise HTTPException(status_code=400, detail="Source code cannot be empty.")

    issues_dicts = [
        issue if isinstance(issue, dict) else issue.model_dump()
        for issue in request.issues
    ] if request.issues else None

    result = generate_code_fix(
        code=request.code,
        language=request.language,
        project_context=request.project_context,
        issues=issues_dicts
    )

    return result
