"""
main.py — FastAPI entry point
Run with: uvicorn app.main:app --reload
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Project API", version="0.1.0")

# CORS — allows the React frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────────────────────────
from app.api.routes import tasks
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])

# Uncomment as your team builds each feature:
# from app.api.routes import projects, agents, conflicts, github
# app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
# app.include_router(agents.router,   prefix="/api/agents",   tags=["Agents"])
# app.include_router(conflicts.router,prefix="/api/conflicts",tags=["Conflicts"])
# app.include_router(github.router,   prefix="/api/github",   tags=["GitHub"])

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Project backend is running"}
