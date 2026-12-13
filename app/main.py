import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv

from app.models.request_models import HealthResponse
from app.services.llm_service import is_gemini_configured
from app.routes.presets import router as presets_router
from app.routes.analyze import router as analyze_router
from app.routes.fix import router as fix_router
from app.routes.verify import router as verify_router
from app.routes.chat import router as chat_router

load_dotenv()

app = FastAPI(
    title="SkillGuard AI API",
    description="Autonomous guardrail platform that reviews, explains, fixes, and verifies AI-generated code.",
    version="1.0.0"
)

# CORS configuration: safe for modern browsers, supports local dev & deployed URLs
cors_origins_env = os.getenv("CORS_ORIGINS", "")
allowed_origins = [o.strip() for o in cors_origins_env.split(",") if o.strip()] if cors_origins_env else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount modular route handlers
app.include_router(presets_router)
app.include_router(analyze_router)
app.include_router(fix_router)
app.include_router(verify_router)
app.include_router(chat_router)


@app.get("/health", response_model=HealthResponse)
@app.get("/api/health", response_model=HealthResponse)
def health_check():
    configured = is_gemini_configured()
    return HealthResponse(
        status="healthy",
        gemini_configured=configured,
        engine_mode="Static + Gemini 3.8 Online" if configured else "Static Rules Only (API Key Missing)",
        message="SkillGuard AI backend is healthy" if configured else "Add GEMINI_API_KEY to .env for full AI review"
    )


# Serve React production build if available (e.g. all-in-one Docker/Render container)
dist_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(dist_dir):
    assets_dir = os.path.join(dist_dir, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/")
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str = ""):
        # Let API endpoints pass through
        if full_path.startswith("api/") or full_path in ["health", "docs", "openapi.json", "redoc"]:
            raise HTTPException(status_code=404, detail="API route not found")
        requested_file = os.path.join(dist_dir, full_path)
        if full_path and os.path.isfile(requested_file):
            return FileResponse(requested_file)
        index_file = os.path.join(dist_dir, "index.html")
        if os.path.exists(index_file):
            return FileResponse(index_file)
        return {"status": "healthy", "message": "SkillGuard AI API is live!"}
else:
    @app.get("/")
    def read_root():
        return {"status": "healthy", "message": "SkillGuard AI API is live!"}
import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

DIST_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.isdir(DIST_DIR):
    assets_dir = os.path.join(DIST_DIR, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = os.path.join(DIST_DIR, full_path)
        if full_path and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(DIST_DIR, "index.html"))
