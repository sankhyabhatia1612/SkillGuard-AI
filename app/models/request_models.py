from pydantic import BaseModel, Field
from typing import List, Optional, Literal

class IssueReference(BaseModel):
    title: str
    url: str

class BeginnerExplanation(BaseModel):
    what_is_happening: str
    why_is_it_wrong: str
    what_could_happen: str
    how_it_works: str
    concept_to_understand: str
    how_to_prevent: str

class CodeIssue(BaseModel):
    id: str
    title: str
    severity: Literal["Critical", "High", "Medium", "Low"]
    cwe_id: Optional[str] = None
    line_number: Optional[int] = None
    code_snippet: Optional[str] = ""
    detection_source: Literal["Static Analysis Rule", "Gemini Contextual AI", "Static Rule + Gemini Confirmed"] = "Gemini Contextual AI"
    confidence: Literal["Confirmed", "Possible Risk"] = "Confirmed"
    explanation: str
    why_it_matters: str
    real_world_consequences: str
    recommended_solution: str
    beginner_guide: BeginnerExplanation
    reference: Optional[IssueReference] = None

class BreakdownScore(BaseModel):
    security: int
    reliability: int
    code_quality: int
    grounding_fidelity: int

class AnalysisResponse(BaseModel):
    detected_language: str
    overall_score: int
    summary: str
    disclaimer: str = "Automated analysis highlights identified risks; manual review and testing remain essential."
    static_rules_executed: List[str] = Field(default_factory=list)
    ai_analysis_status: str = "Completed via Google Gemini"
    breakdown: BreakdownScore
    skills_demonstrated: List[str] = Field(default_factory=list)
    skills_to_improve: List[str] = Field(default_factory=list)
    issues: List[CodeIssue] = Field(default_factory=list)

class MCQQuestion(BaseModel):
    id: str
    question: str
    options: List[str]
    correct_option_index: int
    explanation: str
    remediation_hint: str

class QuizGenerationResponse(BaseModel):
    issue_title: str
    questions: List[MCQQuestion]

class QuizGenerationRequest(BaseModel):
    code: str
    language: str
    issue_title: str
    issue_explanation: str
    recommended_solution: str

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
    gemini_configured: bool = False
    engine_mode: str = "Static Analyzer + Gemini Ready"
    message: str = "SkillGuard AI backend is online"

class CodeAnalysisRequest(BaseModel):
    code: Optional[str] = None
    code_snippet: Optional[str] = None
    language: Optional[str] = "Auto"
    project_name: Optional[str] = "Untitled Project"
    project_context: Optional[str] = None

    def get_code(self) -> str:
        return self.code or self.code_snippet or ""

class FixRequest(BaseModel):
    code: str
    project_context: Optional[str] = "General Application"
    language: str = "Python"
    issues: Optional[List[dict]] = Field(default_factory=list)

class FixResponse(BaseModel):
    original_code: str
    fixed_code: str
    changes_made: List[str] = Field(default_factory=list)
    why_safer: str
    summary_of_changes: str = ""
    review_notice: str = "AI-generated suggestion: review logic carefully and run tests before deploying."

class VerifyRequest(BaseModel):
    question: str
    answer: str
    issue_context: Optional[str] = ""

class VerifyResponse(BaseModel):
    score: int
    correct: bool
    feedback: str
    key_takeaway: Optional[str] = ""


class ChatMessageItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str

class MentorChatRequest(BaseModel):
    message: str
    code: Optional[str] = ""
    language: Optional[str] = "Python"
    project_name: Optional[str] = "Untitled Project"
    issues_summary: Optional[str] = ""
    chat_history: Optional[List[ChatMessageItem]] = Field(default_factory=list)

class MentorChatResponse(BaseModel):
    reply: str
