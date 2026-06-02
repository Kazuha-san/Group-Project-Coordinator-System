# Group-Project-Coordinator-System (Nexus Connect)

**Nexus Connect** is an AI-powered group project coordinator and an agentic web application designed to help student teams seamlessly manage their projects. It acts as an autonomous team leader, guiding users through task assignment, real-time GitHub progress tracking, bottleneck detection, conflict resolution, and an AI-driven step generator that tells your team what to do next.

---

## 🚀 Live Deployment

The application has been successfully deployed to production:
- **Frontend:** Hosted on [Vercel](https://group-project-coordinator-system-sagar-s-projects9.vercel.app)
- **Backend:** Hosted on [Render](https://nexusconnect-i36k.onrender.com)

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

Safe workflow rules:

- Keep local secrets in `.env`; the file is ignored by Git.
- Leave `SCHEDULER_ENABLED=0` for normal local testing unless you intentionally want background jobs running.
- Use a feature branch for work, and merge or push to `main` only when you actually want Vercel and Render to deploy.

---

## ✨ Features

- **Agentic Task Generation:** AI suggests actionable next steps tailored to your project.
- **GitHub Integration:** Real-time synchronization of commits, branches, and PRs.
- **Bottleneck Detection:** Automatically identify stalled tasks and blocked team members.
- **Conflict Resolution:** A dedicated workflow to handle and resolve team disputes through AI mediation.
- **Kanban Board:** Interactive drag-and-drop task management interface.

---

## 🛠 Tech Stack

- **Frontend:** React, Vite, TailwindCSS (or Vanilla CSS)
- **Backend:** Python, FastAPI, Uvicorn
- **Database:** Supabase (PostgreSQL)
- **AI Integration:** Gemini API (Flash & Pro models)


## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the issues page if you want to contribute.
