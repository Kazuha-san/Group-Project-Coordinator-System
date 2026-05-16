"""
main.py — FastAPI entry point
Run with: uvicorn app.main:app --reload
"""

import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import notifications
from app.api.routes import conflicts, github, projects, tasks
from app.api.routes import agents as agents_router
from app.api.routes.users import router as user_router
from app.core.scheduler import poll_all_projects, scheduler

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not scheduler.running:
        scheduler.add_job(poll_all_projects, "interval", minutes=15, id="github_poll_all_projects", replace_existing=True)
        # Run bottleneck analysis every 6 hours across projects
        from app.core.scheduler import poll_project_bottlenecks, poll_project_deadlines, poll_project_summaries
        scheduler.add_job(poll_project_bottlenecks, "interval", hours=6, id="bottleneck_poll_all_projects", replace_existing=True)
        # Run deadline checks once per day
        scheduler.add_job(poll_project_deadlines, "interval", hours=24, id="deadline_poll_all_projects", replace_existing=True)
        # Run daily summaries once per day
        scheduler.add_job(poll_project_summaries, "interval", hours=24, id="summary_poll_all_projects", replace_existing=True)
        scheduler.start()
    try:
        yield
    finally:
        if scheduler.running:
            scheduler.shutdown(wait=False)


app = FastAPI(title="Project API", version="0.1.0", lifespan=lifespan)


app.include_router(notifications.router, prefix="/api/notifications", tags=["Notifications"])

# CORS — allows the React frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(conflicts.router, prefix="/api/conflicts", tags=["Conflicts"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(github.router, prefix="/api/github", tags=["GitHub"])
app.include_router(user_router, prefix="/users", tags=["Users"])
app.include_router(agents_router.router, prefix="/api/agents", tags=["Agents"])

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Project backend is running"}
