# Group-Project-Coordinator-System
AI-Powered Group Project Coordinator — an agentic web application that helps student teams manage projects through task assignment, real-time GitHub progress tracking, bottleneck detection, conflict resolution, and an AI-driven step generator that tells your team what to do next.

## Local development

Backend:

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend:

```powershell
cd frontend
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173/`. The backend health check is `http://127.0.0.1:8000/`.

For local prototype testing, `VALIDATE_GITHUB_REPOS=0` lets you create projects without depending on GitHub API availability. In production, set `ENV=production`, configure real Supabase/GitHub/Gmail secrets, and keep `VALIDATE_GITHUB_REPOS=1`.
