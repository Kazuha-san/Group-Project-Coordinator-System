# ProZypher — Implementation Plan

## Overview

Build a **React JS** project management app (Vite + React 19 + Tailwind CSS 4 + React Router 7) named **ProZypher** (branding: "ProjectSync"). The app supports two dashboard roles (Leader & Team Member) with AI-powered features.

---

## Tech Stack

| Layer | Technology | Source |
|-------|-----------|--------|
| Framework | React 19 + Vite 8 | `frontend Nasir/package.json` |
| CSS | Tailwind CSS 4 (`@tailwindcss/vite`) | `frontend Nasir/package.json` |
| Routing | React Router DOM 7 | `frontend Nasir/package.json` |
| Icons | Google Material Symbols (CDN) | All existing components |
| Fonts | Inter + Literata (Google Fonts) | `frontend Nasir/index.css` |
| Design System | Custom Tailwind `@theme` tokens | `frontend Nasir/index.css` |

---

## App Flow (from `workflow.png`)

```mermaid
graph TD
    A[Login Page] --> B{Existing User?}
    B -->|Yes| C[Login with Email/Password]
    B -->|No| D[Signup - Create Username]
    C --> E[Project View]
    D --> E
    E --> F[Your Projects → Leader Dashboard]
    E --> G[Assigned Projects → Team Dashboard]
    E --> H[New Project → Create Project Wizard → Leader Dashboard]
```

---

## Phase 1: Project Scaffold & Design System

### 1.1 Initialize Vite + React App
```bash
npx -y create-vite@latest ./ --template react
```
Then install dependencies:
```bash
npm install react-router-dom@latest
npm install -D tailwindcss@latest @tailwindcss/vite@latest
```

### 1.2 Design System Setup
- Copy **`frontend Nasir/src/index.css`** as the base global CSS (includes `@theme` tokens, custom utilities like `.ai-gradient-text`, `.glass-panel`, `.heat-*`, etc.)
- Copy **`frontend Nasir/src/index.html`** for Google Fonts + Material Symbols CDN links
- Create **`src/lib/styles.js`** from `DESIGN_GUIDE.md` (shared Tailwind class tokens)

---

## Phase 2: Pages & Components

### Route Structure

| Route | Component | Role | Source |
|-------|-----------|------|--------|
| `/` | `EntryPage` | Public | `Nasir/EntryPage.jsx` |
| `/login` | `LoginPage` | Public | `Nasir/Login.jsx` |
| `/signup` | `NewUserSetup` | Public | `Nasir/NewUserSetup.jsx` |
| `/projects` | `ProjectView` | Auth | `project_selection.html` (restyled as 2-card layout) |
| `/project/:id/leader/*` | `LeaderDashboard` | Leader | `Nasir/DashboardLayout.jsx` shell |
| `/project/:id/team/*` | `TeamDashboard` | Team | `Nasir/DashboardLayout.jsx` shell |
| `/profile` | `ProfilePage` | Auth | `Nasir/ProfilePage.jsx` |

### Leader Dashboard Sub-Routes (nested inside sidebar layout)

| Sub-route | Component | Source Reference |
|-----------|-----------|-----------------|
| `dashboard` | `ProgressDashboard` | `Nasir/CoordinatorDashboard.jsx` — **remove "New Milestone" button** |
| `tasks` | `TaskManagement` | `Nasir/KanbanBoard.jsx` — **draggable columns** (pending → in_progress → done) |
| `team` | `TeamManagement` | `Nasir/TeamManagement.jsx` + invite modal from stitch |
| `ai-insights` | `AIInsights` | `ai_insighter_ui.html` |
| `conflicts` | `ConflictFeed` | `Nasir/ConflictFeed.jsx` |
| `conflicts/:id` | `ConflictDetails` | `Nasir/ConflictDetails.jsx` |
| `github` | `GithubMonitor` | `Nasir/GithubMonitoring.jsx` |
| `timeline` | `TimelineManagement` | `Nasir/ProjectTimeline.jsx` |

### Team Dashboard Sub-Routes

| Sub-route | Component | Source Reference |
|-----------|-----------|-----------------|
| `overview` | `TeamOverview` | stitch `team_dashboard_updated_navigation` |
| `tasks` | `AssignedTasks` | stitch `assigned_tasks_modal_interaction` + detail from `update_progress_with_details_references` |
| `timeline` | `TimelineView` | stitch `timeline_chronos_grid` |
| `github` | `GithubMonitor` | Same as leader (shared component) |
| `conflicts` | `ConflictFeed` | Same as leader (shared component) |

---

## Phase 3: Global Components (every screen)

| Component | Source | Placement |
|-----------|--------|-----------|
| `AIAssistantPulse` (chatbot) | `Nasir/AIAssistantPulse.jsx` | Fixed bottom-right, all screens |
| `UserDropdown` | `stitch/User_dropdown.html` | Navbar top-right |
| `ViewProfile` | `stitch/View_Profile.html` | Modal from dropdown |
| `Notifications` | `stitch/Notification` | Navbar bell icon |
| `CreateProjectWizard` | `Nasir/CreateProjectWizard.jsx` | Modal (2-step) |
| `CreateTaskModal` | `Nasir/CreateTaskModal.jsx` | Modal from Kanban |

---

## Phase 4: Detailed Screen-by-Screen Build Order

### Build Order (dependencies cascade top-down):

1. **`index.css`** — Design system tokens, custom classes
2. **`src/lib/styles.js`** — Shared Tailwind token object
3. **`DashboardLayout`** — Sidebar + navbar + AI bubble (shell for all dashboard pages)
4. **`EntryPage`** → **`LoginPage`** → **`NewUserSetup`** (auth flow)
5. **`ProjectView`** — 2 side-by-side cards (Your Projects / Assigned Projects) + New Project button
6. **`CreateProjectWizard`** — 2-step modal
7. **Leader Dashboard pages** (in order):
   - `ProgressDashboard` (remove New Milestone button)
   - `TaskManagement` (Kanban with drag-and-drop)
   - `CreateTaskModal`
   - `TeamManagement` + invite modal
   - `AIInsights`
   - `ConflictFeed` → `ConflictDetails`
   - `GithubMonitor`
   - `TimelineManagement`
8. **Team Dashboard pages** (in order):
   - `TeamOverview`
   - `AssignedTasks` + task detail
   - `TimelineView`
   - GithubMonitor (reuse)
   - ConflictFeed (reuse)
9. **Global Components**:
   - `AIAssistantPulse`
   - `UserDropdown`
   - `ViewProfile`
   - `Notifications`
10. **App.jsx** — Final routing assembly

---

## Phase 5: Key Implementation Notes

### Drag-and-Drop Kanban (Task Management)
- Implement using HTML5 Drag & Drop API (no external library needed)
- Columns: `pending` → `in_progress` → `completed` (dynamic)
- Tasks should visually lift with shadow on drag
- Drop zones should highlight

### Project View Layout (instruction #3)
> "2 cards both on the side, separated by heading"
- **Left card**: "Your Projects" (Leader badge) → clicking opens Leader Dashboard
- **Right card**: "Assigned Projects" (Member badge) → clicking opens Team Dashboard
- **Top**: Create New Project button

### Backend Integration Comments
Every component should have comments like:
```jsx
{/* TODO: BACKEND INTEGRATION - Fetch projects from GET /api/projects/:userId */}
{/* TODO: BACKEND INTEGRATION - POST /api/tasks to create task */}
{/* TODO: BACKEND INTEGRATION - WebSocket for real-time conflict updates */}
```

### Dynamic Data
- All data should come from **props** or **state** (no hardcoded data in production components)
- Use **mock data** in separate files for development
- The app name should be configurable (currently "ProjectSync")

---

## File Structure

```
d:\proZypher\
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   ├── lib/
│   │   └── styles.js
│   ├── data/
│   │   └── mockData.js
│   ├── components/
│   │   ├── layout/
│   │   │   ├── DashboardLayout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── Navbar.jsx
│   │   ├── common/
│   │   │   ├── AIAssistantPulse.jsx
│   │   │   ├── UserDropdown.jsx
│   │   │   ├── ViewProfile.jsx
│   │   │   ├── Notifications.jsx
│   │   │   └── CreateProjectWizard.jsx
│   │   ├── tasks/
│   │   │   ├── KanbanBoard.jsx
│   │   │   └── CreateTaskModal.jsx
│   │   ├── team/
│   │   │   └── TeamPanel.jsx
│   │   ├── conflicts/
│   │   │   ├── ConflictFeed.jsx
│   │   │   └── ConflictDetails.jsx
│   │   ├── github/
│   │   │   └── GithubMonitor.jsx
│   │   └── ai/
│   │       └── AIInsights.jsx
│   └── pages/
│       ├── EntryPage.jsx
│       ├── LoginPage.jsx
│       ├── NewUserSetup.jsx
│       ├── ProjectView.jsx
│       ├── ProfilePage.jsx
│       ├── leader/
│       │   ├── ProgressDashboard.jsx
│       │   ├── TaskManagement.jsx
│       │   ├── TeamManagement.jsx
│       │   ├── AIInsightsPage.jsx
│       │   ├── ConflictFeedPage.jsx
│       │   ├── ConflictDetailsPage.jsx
│       │   ├── GithubMonitorPage.jsx
│       │   └── TimelineManagement.jsx
│       └── team/
│           ├── TeamOverview.jsx
│           ├── AssignedTasks.jsx
│           ├── TimelineView.jsx
│           ├── GithubMonitorPage.jsx
│           └── ConflictFeedPage.jsx
```

---

## Questions Before Starting

> [!IMPORTANT]
> Please confirm the following before I begin coding:

1. **App name**: Should it be "ProZypher" or "ProjectSync" in the UI? (references use "ProjectSync" and "Nexus" — need to pick one)
2. **Project folder**: Should I create the React app directly in `d:\proZypher\` or in a subfolder like `d:\proZypher\frontend\`?
3. **Should I start building now** or do you want to adjust this plan first?
