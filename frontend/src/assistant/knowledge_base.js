// TODO: Fill this with NexusConnect feature documentation
// Structure: export const KNOWLEDGE_BASE = `...markdown content...`
// This is sent as context to Gemini Flash for RAG responses

export const KNOWLEDGE_BASE = `
# NexusConnect Knowledge Base

## What is NexusConnect?
NexusConnect is a project management platform designed for student project teams. It helps teams organize work, track progress, collaborate effectively, and meet deadlines with AI assistance.

## Key Features

### Projects
- Create projects with names, descriptions, GitHub repo links, and deadlines
- View all your projects on the dashboard
- Each project has its own workspace with tasks, team members, and analytics

### Team Management
- Invite team members by username
- Two roles: Leader (full permissions) and Member (limited permissions)
- Leaders can add/remove members and manage project settings
- Members can view projects and work on assigned tasks

### Task Management (Kanban Board)
- Create tasks with titles, descriptions, due dates, and priorities (Low/Medium/High)
- Assign tasks to team members
- Drag-and-drop tasks between columns: Backlog, To Do, In Progress, Review, Done
- Each task shows assignee, due date, and priority
- Leaders can edit tasks, members can only update status

### AI Agents
NexusConnect has several AI agents that help manage projects:

1. **Bottleneck Agent** - Identifies tasks that are blocking progress and suggests solutions
2. **Step Generator** - Breaks down complex tasks into smaller, manageable steps
3. **Summary Agent** - Creates weekly progress summaries for the team
4. **Deadline Agent** - Monitors approaching deadlines and sends reminders
5. **Conflict Agent** - Detects and helps resolve team conflicts

### GitHub Integration
- Connect your GitHub repository to automatically track commits and pull requests
- See recent activity, open issues, and pull request status
- GitHub activity appears in the project timeline

### Timeline & Deadlines
- Visual timeline shows all tasks and their due dates
- Color-coded by priority and status
- Deadline warnings appear 3 days before due date
- Past due tasks are highlighted in red

### Conflict Resolution
- Team members can raise conflicts when issues arise
- Conflicts are private to the project team
- AI suggests resolution strategies
- Leaders can mark conflicts as resolved

### Broadcast System
- Leaders can send announcements to all project members
- Announcements appear in notifications and project feed
- Useful for important updates, meeting reminders, or general announcements

### Notifications
- Get notified about: task assignments, deadline warnings, conflict updates, broadcasts
- Notification bell in the top right shows unread notifications
- Mark notifications as read individually or all at once

## How To Guides

### Creating a Project
1. Click the "+ New Project" button on the dashboard
2. Fill in project name, description (what you're building), GitHub URL (optional), and deadline
3. Click "Create Project"
4. You'll be taken to the new project workspace where you can add team members

### Adding Team Members
1. Go to your project workspace
2. Click "Team" in the sidebar
3. Click "Add Member"
4. Enter the member's username and select their role (Leader or Member)
5. Click "Invite"

### Creating Tasks
1. In the project workspace, go to the Tasks tab
2. Click "+ New Task" in any column
3. Fill in task details: title, description, assignee, due date, priority
4. Click "Create Task"
5. Drag tasks between columns as they progress

### Using AI Agents
1. Go to the "AI Agents" tab in your project
2. Each agent has an "Activate" button
3. Click to run the agent - they analyze your project and provide insights
4. Review the agent's suggestions and apply them if helpful

### Raising a Conflict
1. In the project workspace, go to the "Conflicts" tab
2. Click "Raise Conflict"
3. Describe the issue clearly and objectively
4. Click "Submit" - the conflict will be visible to all team members

### Sending a Broadcast
1. Leaders can click the megaphone icon in the top right of any project page
2. Type your announcement message
3. Click "Send Broadcast" - it goes to all project members

## Permissions Summary

### Leaders Can:
- Edit project settings
- Add/remove team members
- Create, edit, and delete tasks
- Send broadcasts
- Resolve conflicts
- Run AI agents
- Everything members can do

### Members Can:
- View project details
- Update task status (move between columns)
- Raise conflicts
- View notifications
- Comment on tasks (if implemented)
- View AI agent results

## Troubleshooting

### Can't see a project?
- Make sure you're logged in with the correct account
- Check if you were removed from the project
- Refresh the page

### Task not updating?
- Try refreshing the page
- Make sure you have permission to edit the task
- Check your internet connection

### AI agent not working?
- Some agents require certain conditions (like having tasks or team members)
- Try again in a few minutes
- Contact support if the issue persists

## Need More Help?
Contact the NexusConnect support team or check the documentation for detailed guides.
`;