"""
main.py — FastAPI entry point
Run with: uvicorn app.main:app --reload
"""

import os
import logging
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Request, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

# Rate limiting (SlowAPI)
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.core.limiter import limiter
from app.core.groq_client import GroqBudgetExceeded
from app.core.features import GITHUB_CONNECTOR_ENABLED, GOOGLE_DRIVE_ENABLED
from app.core.gmail import gmail_notifications_enabled

from app.core.scheduler import poll_all_projects, drive_poll_all_projects, scheduler

load_dotenv()

# Ensure WARNING/ERROR from every module-level logger (e.g. "nexus.ai") actually
# reaches the console. Without this, failures inside agents/AI calls are logged
# but never shown, making them look like silent successes.
logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)s:%(name)s: %(message)s",
)

logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)

# Environment
ENV = os.environ.get("ENV", "development").lower()
SCHEDULER_ENABLED = os.environ.get("SCHEDULER_ENABLED", "0").lower() in ("1", "true", "yes")


@asynccontextmanager
async def lifespan(app: FastAPI):
    import logging
    logger = logging.getLogger("app.main")
    
    missing_vars = []
    if not os.environ.get("GMAIL_CLIENT_ID") and not os.environ.get("GOOGLE_CLIENT_ID"):
        missing_vars.append("GMAIL_CLIENT_ID")
    if not os.environ.get("GMAIL_CLIENT_SECRET") and not os.environ.get("GOOGLE_CLIENT_SECRET"):
        missing_vars.append("GMAIL_CLIENT_SECRET")
    if not os.environ.get("GMAIL_REFRESH_TOKEN") and not os.environ.get("GOOGLE_REFRESH_TOKEN"):
        missing_vars.append("GMAIL_REFRESH_TOKEN")
        
    if not gmail_notifications_enabled():
        logger.info("Gmail notifications disabled by configuration")
    elif missing_vars:
        logger.warning(f"Gmail notifications DISABLED — missing env vars: {missing_vars}")
    else:
        logger.info("Gmail notifications ENABLED")

    # Initialize async Supabase client
    from app.core.supabase import init_supabase, set_supabase_client
    db = await init_supabase()
    app.state.db = db
    set_supabase_client(db)
    logger.info("Supabase async client initialized")
    
    # Scheduler is optional for production; control via SCHEDULER_ENABLED env var
    if SCHEDULER_ENABLED:
        if not scheduler.running:
            from apscheduler.triggers.cron import CronTrigger
            from app.core.scheduler import (
                poll_project_deadlines,
                rebuild_all_project_memories, 
                poll_project_health, verify_pending_completions,
                poll_all_insight_bundles, cleanup_expired_ai_outputs,
                run_scheduled_job
            )

            def add_distributed_job(job_id, callback, trigger):
                scheduler.add_job(
                    run_scheduled_job,
                    trigger,
                    args=[job_id, callback],
                    id=job_id,
                )

            add_distributed_job(
                "memory_rebuild",
                rebuild_all_project_memories,
                CronTrigger(hour=0, minute=0),
            )
            if GITHUB_CONNECTOR_ENABLED or GOOGLE_DRIVE_ENABLED:
                add_distributed_job(
                    "github_drive_poll",
                    poll_all_projects,
                    CronTrigger(hour=2, minute=0),
                )
            if GOOGLE_DRIVE_ENABLED:
                add_distributed_job(
                    "drive_poll",
                    drive_poll_all_projects,
                    CronTrigger(hour=2, minute=30),
                )
            add_distributed_job(
                "health_poll",
                poll_project_health,
                CronTrigger(hour=6, minute=0),
            )
            add_distributed_job(
                "deadline_poll",
                poll_project_deadlines,
                CronTrigger(hour=14, minute=0),
            )
            add_distributed_job(
                "verify_completions",
                verify_pending_completions,
                CronTrigger(hour=22, minute=0),
            )
            add_distributed_job(
                "insights_bundle_poll",
                poll_all_insight_bundles,
                CronTrigger(hour="*/12", minute=0),
            )
            add_distributed_job(
                "ai_output_cleanup",
                cleanup_expired_ai_outputs,
                CronTrigger(hour=3, minute=0),
            )
            scheduler.start()
    try:
        yield
    finally:
        if scheduler.running:
            scheduler.shutdown(wait=False)


# Configure docs visibility in production
docs_url = None if ENV == "production" else "/docs"
redoc_url = None if ENV == "production" else "/redoc"
openapi_url = None if ENV == "production" else "/openapi.json"

app = FastAPI(title=os.environ.get("APP_NAME", "Project API"), version=os.environ.get("APP_VERSION", "0.1.0"), lifespan=lifespan, docs_url=docs_url, redoc_url=redoc_url, openapi_url=openapi_url)


@app.exception_handler(GroqBudgetExceeded)
async def groq_budget_exceeded_handler(request: Request, exc: GroqBudgetExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": str(exc), "service_unavailable": True},
        headers={"Retry-After": str(exc.retry_after)},
    )


# CORS — allows the React frontend to talk to this backend
# Note: GitHub Actions agent trigger endpoints do NOT require CORS headers
# because they are server-to-server calls via curl, not browser calls.
raw_frontend_url = os.environ.get("FRONTEND_URL", "").strip()
PRODUCTION_FRONTEND_URL = raw_frontend_url.rstrip("/") if raw_frontend_url else "https://nexusconnect-project-management.vercel.app"
frontend_origins = raw_frontend_url if raw_frontend_url else PRODUCTION_FRONTEND_URL

if frontend_origins.strip() == "*":
    allow_origins = ["*"]
else:
    allow_origins = [u.strip().rstrip("/") for u in frontend_origins.split(",") if u.strip()]

dev_origins = [
    PRODUCTION_FRONTEND_URL,
    "http://localhost:5173",
    "http://localhost:5173/",
    "http://localhost:3000",
    "http://localhost:3000/",
    "http://localhost:5174",
    "http://localhost:5174/",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5173/",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5174/",
]
for origin in dev_origins:
    normalized_origin = origin.rstrip("/")
    if normalized_origin not in allow_origins:
        allow_origins.append(normalized_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["x-user-created", "x-unread-count"],
)

# Attach SlowAPI limiter and exception handler to the app
app.state.limiter = limiter

# Custom RateLimitExceeded handler that returns CORS headers
@app.exception_handler(RateLimitExceeded)
async def custom_rate_limit_handler(request: Request, exc: RateLimitExceeded):
    response = JSONResponse(
        status_code=429,
        content={"detail": "Too many requests. Please try again in a moment."},
    )
    origin = request.headers.get("origin")
    if origin:
        if "*" in allow_origins or origin in allow_origins:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
    elif "*" in allow_origins:
        response.headers["Access-Control-Allow-Origin"] = "*"
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    print(f"[UNHANDLED] {request.method} {request.url.path}: {type(exc).__name__}: {exc}")
    detail = (
        "Internal server error"
        if ENV == "production"
        else f"{type(exc).__name__}: {str(exc)}"
    )
    response = JSONResponse(
        status_code=500,
        content={"detail": detail},
    )
    origin = request.headers.get("origin")
    if origin:
        if "*" in allow_origins or origin in allow_origins:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
    elif "*" in allow_origins:
        response.headers["Access-Control-Allow-Origin"] = "*"
    return response


# Database dependency - gets Supabase client from app state
def get_db(request: Request):
    """FastAPI dependency that returns the async Supabase client from app state."""
    return request.app.state.db


# Import route modules after limiter is available to avoid circular imports
from app.api.routes import notifications
from app.api.routes import communications, conflicts, github, projects, tasks, drive_routes, invites, workspace, review
from app.api.routes import agents as agents_router
from app.api.routes.users import router as user_router
from app.api.routes import connector_chat
# from app.api.routes import assistant

# Register routers after middleware so CORS is applied to all routes
app.include_router(notifications.router, prefix="/api/notifications", tags=["Notifications"])
app.include_router(communications.router, prefix="/api/communications", tags=["Communications"])
app.include_router(conflicts.router, prefix="/api/conflicts", tags=["Conflicts"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(review.router, prefix="/api/review", tags=["review"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(github.router, prefix="/api/github", tags=["GitHub"])
app.include_router(drive_routes.router, prefix="/api/drive", tags=["Drive"])
app.include_router(user_router, prefix="/api/users", tags=["Users"])
app.include_router(agents_router.router, prefix="/api/agents", tags=["Agents"])
app.include_router(connector_chat.router, prefix="/api/connector-chat", tags=["Connector Chat"])
# app.include_router(assistant.router, prefix="/api/assistant", tags=["Assistant"])
app.include_router(invites.router, prefix="/api/invites", tags=["invites"])
app.include_router(workspace.router, prefix="/api/workspace", tags=["Workspace"])

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Project backend is running"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8000)))