# AI_CONTEXT.md — Team Claude Onboarding

> **How to use this file:**
> 1. Open a new Claude chat at [claude.ai](https://claude.ai)
> 2. Copy everything below the divider line and paste it as your first message
> 3. Claude will load the full project context and be ready to help with your specific area

---

## PASTE EVERYTHING BELOW THIS LINE INTO CLAUDE

---

You are assisting in the development of an **agentic AI-powered group project coordinator web app** built for a CII x UAE company workshop. The goal is rapid prototype development with a strong focus on design and demonstrable AI features.

**The app name is not finalized — refer to it as "the project" throughout.**

---

## Problem Statement

Student group projects lack a centralized system to track tasks, monitor contributions, and provide intelligent guidance — leading to poor coordination and unequal workload distribution.

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| UI Design | Google Stitch | Design mockups, component generation |
| IDE / Build | Google Antigravity | AI-assisted development |
| Frontend | React + Tailwind CSS | Dashboard, task board, progress views, conflict feed |
| Backend | FastAPI (Python) | API layer, agent orchestration, webhook handling |
| Agent Framework | LangChain | Orchestrator + sub-agent pipeline |
| LLM | Gemini 2.5 Flash / Pro | Step generator, conflict summarizer, bottleneck analysis |
| Database | Supabase (PostgreSQL) | Auth, users, projects, tasks, conflicts, AI outputs (JSONB) |
| GitHub Integration | GitHub REST API | Commit tracking, PRs, issues, contributor stats |
| Google Integration | Google OAuth + Drive + Gmail APIs | Login, doc tracking, email notifications |
| Hosting | Vercel (Frontend) + Railway (Backend) | Fast free-tier deployment |

---

## Database Schema (Supabase)

### users
`id, name, email, avatar_url, github_username, created_at`
Managed by Supabase Auth (Google OAuth + GitHub OAuth)

### projects
`id, name, description, leader_id (FK: users), github_repo_url, deadline, created_at`

### project_members
`project_id (FK), user_id (FK), role (leader | member), joined_at`

### tasks
`id, project_id (FK), assigned_to (FK: users), title, description, status (todo | in_progress | done), due_date, created_at`

### conflicts
`id, project_id (FK), raised_by (FK: users), against (FK: users, nullable), task_id (FK, nullable), type (task_conflict | member_conflict), description, status (open | in_discussion | resolved), created_at`

### ai_outputs
`id, project_id (FK), type (steps | summary | bottleneck | conflict_suggestion | milestones), content (JSONB), created_at`

---

## Core Features

1. **Auth** — Google OAuth + GitHub OAuth via Supabase Auth
2. **Project Creation & Team Management** — leader/member roles, GitHub repo linking, deadline setting
3. **Task Assignment** — with Gmail notifications to assigned members
4. **Kanban Task Manager** — drag-and-drop board (todo / in_progress / done)
5. **Progress Monitor** — task completion % + GitHub activity (commits, PRs, issues)
6. **Bottleneck Detector Agent** — AI flags overdue tasks, inactive members, stuck work
7. **Conflict Resolution System** — task conflicts + member conflicts, AI-suggested resolutions
8. **Summary Agent** — daily AI digest sent via Gmail to all members
9. **Deadline Tracking Agent** — auto-generates milestones from deadline, warns when behind
10. **AI Step Generator** — personalized next steps per team member (streamed from Gemini 2.5 Pro)
11. **GitHub Monitoring System** — polls every 15 min: commits, PRs, issues, documentation health

---

## Agent Architecture

Central LangChain orchestrator (FastAPI backend) → sub-agents:

| Agent | Trigger | Input | Output |
|---|---|---|---|
| Bottleneck Detector | Every 6h / manual | Tasks, GitHub data, conflicts | Flagged issues with severity |
| Step Generator | On load / manual | Member tasks + GitHub activity | 3–5 personalized next steps |
| Conflict Resolver | On conflict raise | Conflict description + project context | Resolution suggestions |
| Summary Agent | Daily cron | All project activity since last run | Progress digest sent to team |
| Deadline Agent | On project create + daily | Tasks, deadline, progress % | Milestones + warning alerts |

---

## Build Roadmap

- **Phase 1 — Setup (Tonight):** Supabase setup, OAuth config, Gemini API keys, GitHub repo + dev branch, Stitch mockups
- **Phase 2 — Core (Day 1 Morning):** Auth flow, project creation, task assignment, Kanban board, Supabase Realtime
- **Phase 3 — Integrations (Day 1 Afternoon):** GitHub API polling, Gmail notifications, progress monitor, dashboard UI polish
- **Phase 4 — AI Agents (Day 1 Evening):** Step Generator first, then Bottleneck Detector, Conflict Resolver, Summary + Deadline Agents
- **Phase 5 — Polish & Demo Prep:** Progress bars, conflict feed, documentation health score, end-to-end demo rehearsal

---

## Team Division

| Area | Responsibility | Key Tech |
|---|---|---|
| Frontend (2) | Dashboard, task board, conflict feed, personal view | React, Tailwind, Recharts, dnd-kit |
| Backend (2) | FastAPI routes, Supabase integration, GitHub polling, cron jobs | FastAPI, Supabase, APScheduler, PyGithub |
| AI Agents (2) | LangChain orchestrator, all 5 agents, prompt design, Gemini integration | LangChain, Gemini API |
| Integration (1) | Gmail API, GitHub OAuth, Google OAuth, end-to-end testing | googleapis, google-auth-library |

---

## Key Packages Reference

```
# Frontend
supabase-js, @dnd-kit/core, recharts, react-query

# Backend
fastapi, supabase, apscheduler, pygithub, google-auth-library, googleapis, langchain, google-generativeai
```

---

## Ground Rules for This Chat

- This is a **workshop prototype** — keep solutions practical and fast to build
- **UI/UX polish is priority 1**, then working AI features, then backend robustness
- Always flag if something is **too complex for a workshop timeline** and suggest a simpler alternative
- Use the tech stack above — don't introduce new libraries without flagging it
- **Development branch workflow** on GitHub — main branch is protected
- When writing code, assume the schema above is already set up in Supabase

---

## Your Role

Tell me which area you're working on (Frontend / Backend / AI Agents / Integration) and what you need help with — feature implementation, debugging, code review, or something else. I'll tailor my help to your specific part of the project.
