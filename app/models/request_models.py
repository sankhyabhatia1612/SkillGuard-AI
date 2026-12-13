from pydantic import BaseModel, Field
from typing import List, Optional, Literal

class IssueReference(BaseModel):
    title: str = "OWASP Security Guidelines"
    url: str = "https://owasp.org"

class CodeIssue(BaseModel):
    id: Optional[str] = "issue-1"
    severity: Literal["critical", "high", "medium", "low"] = "critical"  # critical, high, medium, low
    line_number: Optional[int] = 1
    title: str = "Security & Logic Vulnerability"
    code_snippet: Optional[str] = ""
    explanation: str = "Detailed explanation of the flaw."
    why_it_matters: str = "Impact on production environment."
    skill_to_learn: str = "Secure Coding Standards"
    recommended_improvement: str = "Use sanitized and parameterized inputs."
    verification_question: str = "How does this patch eliminate the vulnerability?"
    reference: Optional[IssueReference] = Field(default_factory=IssueReference)

class BreakdownScore(BaseModel):
    security: int = 70
    reliability: int = 75
    code_quality: int = 80
    ai_risk: int = 15

class AnalysisResponse(BaseModel):
    overall_score: int = 75
    summary: str = "Code analysis completed with identified areas for improvement."
    breakdown: BreakdownScore = Field(default_factory=BreakdownScore)
    ai_hallucination_detected: bool = False
    ai_hallucination_notes: Optional[str] = ""
    skills_demonstrated: List[str] = ["Basic Logic Implementation"]
    skills_to_improve: List[str] = ["Input Sanitization", "Error Handling"]
    issues: List[CodeIssue] = Field(default_factory=list)

class PresetSnippet(BaseModel):
    id: str
    title: str
    language: str
    category: str
    description: str
    context: str
    code: str

class HealthResponse(BaseModel):
    status: str = "healthy"
    engine_mode: str = "Guard Mode Online (Gemini 2.5 Flash)"
    message: str = "SkillGuard backend is healthy"

class CodeAnalysisRequest(BaseModel):
    code: Optional[str] = None
    code_snippet: Optional[str] = None
    language: Optional[str] = "Python"
    project_context: Optional[str] = "General Application"
    review_mode: Optional[str] = "balanced"

    def get_code(self) -> str:
        return self.code or self.code_snippet or ""

class FixRequest(BaseModel):
    code: str
    language: Optional[str] = "Python"
    project_context: Optional[str] = "General Application"
    issues: Optional[List[dict]] = Field(default_factory=list)

class FixResponse(BaseModel):
    original_code: Optional[str] = ""
    fixed_code: str
    summary_of_changes: List[str] = Field(default_factory=list)
    security_improvements: List[str] = Field(default_factory=list)
    explanation: str = ""

class VerifyRequest(BaseModel):
    question: str
    answer: str
    issue_context: Optional[str] = ""

class VerifyResponse(BaseModel):
    score: int
    correct: bool
    feedback: str
    rubric: Optional[str] = "Assessed based on technical accuracy and security awareness."
    key_takeaway: Optional[str] = "Always validate user input before processing."