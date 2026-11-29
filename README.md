# Group-Project-Coordinator-System (Nexus Connect)

**Nexus Connect** is an AI-powered group project coordinator and an agentic web application designed to help student teams seamlessly manage their projects. It acts as an autonomous team leader, guiding users through task assignment, real-time GitHub progress tracking, bottleneck detection, conflict resolution, and an AI-driven step generator that tells your team what to do next.

---

## Deployment

The repository is configured for a Vercel frontend and a Render FastAPI backend. `render.yaml` defines the backend service; `frontend/vercel.json` provides SPA routing. Keep all private credentials in platform environment settings, never in Vite variables or committed files.

### First deployment

1. **Prepare Supabase.** Create a project and apply the database migration from the repository root:

   ```powershell
   npx --yes supabase@latest login
   npx --yes supabase@latest link --project-ref <project-ref>
   npx --yes supabase@latest db push
   ```

   Copy the project URL, anon key, and service-role key from the Supabase API settings. The service-role key is backend-only.

2. **Create the Vercel frontend.** Import the GitHub repository, set the project root directory to `frontend`, and use the Vite defaults (`npm run build`, output directory `dist`). Add these environment variables for Production:

   | Variable | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Supabase project URL |
   | `VITE_SUPABASE_ANON_KEY` | Supabase anon/publishable key |
   | `VITE_API_URL` | Leave empty for the first deployment |
   | `VITE_GITHUB_CONNECTOR_ENABLED` | `false` |
   | `VITE_GOOGLE_DRIVE_ENABLED` | `false` |
   | `VITE_GOOGLE_OAUTH_ENABLED` | `false` |

   Deploy once and copy the production origin, for example `https://your-project.vercel.app`.

3. **Create the Render backend.** In Render, choose **New → Blueprint**, select this repository, and apply `render.yaml`. Enter the prompted values:

   | Variable | Value |
   | --- | --- |
   | `FRONTEND_URL` | One canonical Vercel production origin (include `https://`, no path); use your custom domain here if that is the URL users will visit |
   | `SUPABASE_URL` | Supabase project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role/secret key |
   | `GROQ_API_KEY` | Your Groq API key |

   Wait for the service to become healthy. Its root health endpoint should return `{"status":"ok",...}`. Keep the optional integrations and scheduler disabled unless you intentionally configure them. The free Render plan can spin down while idle, so the first request after inactivity may be slow.

4. **Connect Vercel to Render.** In Vercel, set `VITE_API_URL` to the Render service origin only (for example `https://nexusconnect-api.onrender.com` — no `/api` suffix), then redeploy so Vite bakes it into the frontend.

5. **Configure Supabase Auth URLs.** In Supabase Authentication URL settings, set the Site URL to the Vercel production origin and add it to the redirect URL allowlist. Add your custom domain there too, if applicable.

6. **Optional demo data.** To seed the demo account and sample projects, copy `backend/.env.example` to `backend/.env`, fill in `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `DEMO_LOGIN_PASSWORD`, then run from the repository root:

   ```powershell
   python backend\scripts\seed_demo_data.py --confirm-project-ref <project-ref>
   ```

   Verify the project ref before running this command; it creates or updates demo users and records in that Supabase project.

Production deploys are separate from local development. You can run and test changes locally without affecting the live app as long as you do not push to `main`.

---

## Local Development

Use the local backend + frontend pair for all development work:

1. Start the backend from `backend/`:
	- `python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000`
2. Start the frontend from `frontend/`:
	- `npm run dev`
3. Open `http://localhost:5173` in the browser.

If you are in VS Code, you can also run the `dev:local` task to start both servers in parallel.

The Vite dev server proxies `/api` requests to `http://127.0.0.1:8000`, so the frontend can talk to the local FastAPI server without changing production settings.
Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`, then fill in the new project values. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GROQ_API_KEY` in `backend/.env`; set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env`. Never put the service-role key in the frontend or share it in chat.
Set `GMAIL_NOTIFICATIONS_ENABLED=false` in `backend/.env` for demos; this blocks Gmail sends even if Google credentials are configured.
To provision the hosted demo account and seed two leader/member projects, set `DEMO_LOGIN_EMAIL` and `DEMO_LOGIN_PASSWORD` in `backend/.env`, then run `python scripts/seed_demo_data.py --confirm-project-ref <project-ref>` from `backend/`. This writes demo auth users and sample records to the Supabase project named by `SUPABASE_URL`; verify the target before running it. The script prints the primary demo login so it can be used in the UI.

For a new, empty Supabase project, apply [`supabase/migrations/20261129000000_baseline.sql`](./supabase/migrations/20261129000000_baseline.sql) before using the app. It creates the application tables, indexes, membership-based RLS policies, avatar storage rules, and a 90-day AI-output retention function/trigger. The backend uses the service-role key; browser access is restricted by RLS.

Supabase CLI is initialized in `supabase/`. For the first remote migration, authenticate and link the project once, then push:

```powershell
npx --yes supabase@latest login
npx --yes supabase@latest link --project-ref <project-ref>
npx --yes supabase@latest db push
```

The CLI will request the database password when linking. This is separate from the anon and service-role API keys; do not put it in frontend config or commit it. Once linked, apply future migrations with `npx --yes supabase@latest db push`—you do not need to use the dashboard each time.

GitHub, Google Drive, and Google OAuth are disabled by default for the demo. To keep them disabled, leave `GITHUB_CONNECTOR_ENABLED=false` and `GOOGLE_DRIVE_ENABLED=false` in the backend environment, and `VITE_GITHUB_CONNECTOR_ENABLED=false`, `VITE_GOOGLE_DRIVE_ENABLED=false`, and `VITE_GOOGLE_OAUTH_ENABLED=false` in the frontend environment. Google OAuth is unavailable; email/password login remains enabled. Changes to Vite variables require rebuilding the frontend.

Groq requests are capped per backend process by default: 20 requests/minute, 700 requests/rolling day, 6,000 estimated tokens/minute, 150,000 estimated tokens/rolling day, two concurrent calls, and at most 2,048 completion tokens per call. Successful non-streaming calls reconcile the preflight token reservation with Groq's reported usage; failed attempts retain their conservative reservation. Authenticated API rate limits use a hash of the bearer token; unauthenticated limits use the remote address. SlowAPI and Groq in-memory budgets remain per process, so provider account limits are still required when scaling to multiple backend processes. The caps can be lowered or raised within the published free-tier ceilings using `GROQ_MAX_REQUESTS_PER_MINUTE`, `GROQ_MAX_REQUESTS_PER_DAY`, `GROQ_MAX_TOKENS_PER_MINUTE`, `GROQ_MAX_TOKENS_PER_DAY`, `GROQ_MAX_COMPLETION_TOKENS`, and `GROQ_MAX_CONCURRENT_REQUESTS`.

AI Insights runs its health, timeline, summary, bottleneck, and leader-next-step features sequentially. Health, timeline, and summary use the fast Groq model; bottleneck and leader-next-step use the stronger model. Results are cached per project and reused until the structural signature changes: project metadata/deadline/type, membership and review permissions, task status/assignee/due date/priority, or conflict status/severity. Successful features remain cached for 24 hours, while failed features retain retry timing and are retried independently; the UI schedules a refresh when a retry becomes due. Task text, comments, proof, and timestamps do not trigger regeneration. Requests that hit the local per-minute token/request budget wait briefly for capacity before being rejected; queue coordination is in-process and does not serialize work across multiple backend instances.

When `SCHEDULER_ENABLED=1`, background jobs use Supabase-backed expiring locks so multiple Render instances do not run the same job concurrently. The new migration is required for these locks. AI output history older than 90 days is removed by a database trigger on new outputs and by the daily cleanup job.

These in-memory caps are per process and reset when it restarts. Groq applies organization-level limits too; keep its account limits enabled and use a shared limiter before deploying multiple backend workers or instances. See [Groq rate limits](https://console.groq.com/docs/rate-limits) for the current limits on your account.

Safe workflow rules:

- Keep local secrets in `.env`; the file is ignored by Git.
- Leave `SCHEDULER_ENABLED=0` for normal local testing unless you intentionally want background jobs running.
- Use a feature branch for work, and merge or push to `main` only when you actually want Vercel and Render to deploy.

---

## ✨ Features

- **Agentic Task Generation:** AI suggests actionable next steps tailored to your project.
- **GitHub Integration:** Optional synchronization of commits, branches, and PRs (disabled by default for demos).
- **Bottleneck Detection:** Automatically identify stalled tasks and blocked team members.
- **Conflict Resolution:** A dedicated workflow to handle and resolve team disputes through AI mediation.
- **Kanban Board:** Interactive drag-and-drop task management interface.

---

## 🛠 Tech Stack

- **Frontend:** React, Vite, TailwindCSS (or Vanilla CSS)
- **Backend:** Python, FastAPI, Uvicorn
- **Database:** Supabase (PostgreSQL)
- **AI Integration:** Groq Cloud (`openai/gpt-oss-120b` for complex analysis and `openai/gpt-oss-20b` for fast tasks and fallback)


## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the issues page if you want to contribute.
