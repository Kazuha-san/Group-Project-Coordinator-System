// NexusConnect AI Assistant Knowledge Base
// Reflects full feature set as of current build

export const KNOWLEDGE_BASE = `
# NexusConnect Knowledge Base

## What is NexusConnect?
NexusConnect is an AI-powered project management platform built for student project teams. It combines task management, team coordination, AI-driven insights, and external integrations (GitHub, Google Drive) into one unified workspace. The AI assistant — Nexus — sits at the center of the experience and can answer questions, create projects, create tasks, and surface live project intelligence on demand.

## The Nexus AI Assistant
Nexus is the built-in AI assistant available throughout the app. It has two operating modes:

**No project open (main screen):**
- Answer any question about NexusConnect features and how to use the platform
- Detect when you want to create a project and launch the guided agentic creation flow

**Inside an open project:**
- Answer questions about your specific project using live data (tasks, members, GitHub, Drive, conflicts)
- Trigger specialized agents: bottleneck analysis, deadline check, weekly summary, your assigned tasks, conflict overview, GitHub activity, Drive files

**Agentic Project Creation Flow:**
Nexus guides you conversationally to collect: project name, description, type (software/research/business/other), deadline, key deliverables, initial tasks, team member emails, and optional GitHub/Drive connector URLs. It then generates a full project plan — shown as a reviewable artifact card — which you confirm before Nexus automatically creates the project, invites members by email (verifying they have NexusConnect accounts), and creates all tasks with assignments in one step.

**Agentic Task Creation Flow:**
Inside an open project, Nexus can create one task or a bulk list of tasks. Provide task names, due dates, priorities, and optionally who to assign them to. Nexus creates all tasks in the database immediately.

**Chat History:**
Past conversations are saved to your browser and organized by Today / Yesterday / Older. Access them via the menu icon in the top-left of the chat panel. Start fresh with the New Chat button.

## Projects & Workspaces
- Create projects with name, description, project type, GitHub repo URL, Google Drive folder URL, and deadline
- Each project has its own workspace: tasks board, team members, AI insights report, GitHub monitor, Drive monitor, conflict tracker, broadcasts, and whisper messages
- Project health is continuously monitored by AI agents
- Leaders have full permissions; members have limited permissions

## Team Management
- Invite members by email — NexusConnect verifies the email has an account before sending the invite
- Two roles: Leader (full access) and Member (task-level access)
- Skill Badges: assign custom role labels (e.g. "Frontend Developer", "UI/UX Designer")
- Skill Descriptions: detailed expertise text used by AI agents for smart task assignment
- Leaders can remove members and change roles from project settings

## Task Management (Kanban Board)
- Three columns: To Do → In Progress → Done
- Drag and drop tasks between columns
- Each task has: title, description, due date, priority (Low/Medium/High), status, assigned member
- Task dependency tracking (a task can depend on other tasks)
- Task completion reports with optional file attachments
- AI-enhanced descriptions: Nexus can automatically improve task descriptions

## AI Insights Report (Leader Only)
The AI Insights page shows a live, auto-refreshing report with independent sections:
- **Bottleneck Analysis** — refreshes every 10 minutes — identifies blocked tasks and suggests actions
- **Project Summary** — refreshes every 20 minutes — weekly progress narrative
- **Task Summary** — refreshes every 20 minutes — member-level task breakdown
- **Deadline / Timeline** — refreshes every 30 minutes — milestone tracking, schedule health
- **Conflict Overview** — lists open conflicts and suggested resolutions
- Each section shows its own "Updated HH:MM" timestamp and a "Refreshing..." indicator
- A "Refresh All" button forces all sections to re-fetch immediately
- If Gemini AI is temporarily overloaded, each section shows a yellow "AI Temporarily Unavailable" banner instead of silent failure — this is a free-tier API limitation and not a system error

## GitHub Integration
- Connect a GitHub repository to your project for automatic monitoring
- View last 50 commits with authors, messages, and timestamps
- 14-day commit activity chart
- Top 30 contributors with contribution counts
- Track up to 30 pull requests (open/closed/merged) with reviewers
- Monitor up to 30 issues with labels and assignees
- Branch analysis: up to 20 branches with ahead/behind status vs default branch
- Repository health metrics: open issues, open PRs, total commits, contributor count

## Google Drive Integration
- Connect a Google Drive folder for document monitoring
- View files in the connected folder with type indicators
- AI Drive Agent analyzes document collaboration patterns

## Conflict Management
- Raise conflicts between team members or about specific tasks
- Two types: task_conflict and member_conflict
- Three severities: minor, moderate, major
- Lifecycle: open → in_discussion → resolved
- Conflict messages thread for discussion
- AI suggests resolution actions
- Conflict log tracks all status changes

## Communications
- **Broadcasts**: Leader sends announcements, meeting reports, plans, or files to the whole team. Broadcasts can be pinned.
- **Whispers**: Private direct messages between team members within a project. Supports file attachments. Unread count shown in header.

## Progress Dashboards
- **Leader Progress Dashboard**: Full team performance view — combined scores, task completion rates, GitHub activity index, verification health per member
- **Team Overview (Member)**: Each member sees their own assigned tasks, personal progress, and an AI-generated daily summary

## Notifications
Real-time notifications for: task assigned, task overdue, task completed, conflict raised, conflict resolved, conflict message, broadcast, whisper, member joined, member left, bottleneck found, milestone warning, summary ready, performance report

## AI Enhancement Features
Nexus can automatically improve the quality of:
- Project descriptions (using tech stack, deliverables, and constraints as context)
- Task descriptions (using prerequisites, technologies, and acceptance criteria)
- Conflict reports (using what happened and the impact)
These enhancements are triggered from the respective creation/edit forms.

## What Nexus Cannot Do
- Add or remove members directly (use project settings for this)
- Delete projects or tasks
- Access other users' private data
- Perform actions outside the currently logged-in user's projects
- Guarantee results when Gemini API is temporarily overloaded (free-tier limitation)
`
