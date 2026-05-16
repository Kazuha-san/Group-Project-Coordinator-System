"""
main.py — FastAPI entry point
Run with: uvicorn app.main:app --reload
"""

import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import notifications

load_dotenv()



app = FastAPI(title="Project API", version="0.1.0")


app.include_router(notifications.router, prefix="/api/notifications", tags=["Notifications"])

# CORS — allows the React frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────────────────────────
from app.api.routes import conflicts, github, projects, tasks
from app.core.scheduler import poll_all_projects, scheduler
from app.api.routes.users import router as user_router


app.include_router(conflicts.router, prefix="/api/conflicts", tags=["Conflicts"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(github.router, prefix="/api/github", tags=["GitHub"])
app.include_router(user_router,prefix="/users",tags=["Users"])

@app.on_event("startup")
async def startup():
    if not scheduler.running:
        scheduler.add_job(poll_all_projects, "interval", minutes=15, id="github_poll_all_projects", replace_existing=True)
        scheduler.start()


@app.on_event("shutdown")
async def shutdown():
    if scheduler.running:
        scheduler.shutdown(wait=False)

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Project backend is running"}
