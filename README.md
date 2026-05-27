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

## Deployment

Backend on Render:

1. Create a new Render Web Service from this repository using the root `render.yaml`.
2. Set `ENV=production`, `FRONTEND_URL` to your Vercel production URL, and `FRONTEND_ORIGIN_REGEX` to `https://.*\\.vercel\\.app` if you want preview deployments to work too.
3. Add the required backend secrets in Render: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `GEMINI_API_KEY`, `GITHUB_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and any other service credentials you already use locally.

Frontend on Vercel:

1. Import the `frontend/` directory as a Vercel project.
2. Set `VITE_API_URL` to your Render backend URL, for example `https://your-service.onrender.com`.
3. Leave the build command as `npm run build` and the output directory as `dist`.

The frontend already routes all API calls through `VITE_API_URL`, and the backend CORS layer now accepts your Render/Vercel origin setup.
