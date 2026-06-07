// NexusConnect AI Assistant Knowledge Base
// Updated with accurate feature descriptions as of current app state

export const KNOWLEDGE_BASE = `
# NexusConnect Knowledge Base

## What is NexusConnect?
NexusConnect is an intelligent project management platform designed for student project teams. It combines task management, team collaboration, AI-powered insights, and integrated tools (GitHub, Google Drive) to help teams work more effectively and meet deadlines.

## Key Features

### Projects & Workspaces
- Create projects with names, detailed descriptions, GitHub repository links, and deadlines
- Each project has its own dedicated workspace with tasks, team members, AI insights, and connectors
- Visual timeline shows all tasks and their due dates color-coded by priority
- Project health monitoring with AI-generated reports

### Team Management with Skill Badges
- Invite team members by username with two roles: Leader (full permissions) and Member (limited permissions)
- **Skill Badges**: Assign custom role badges to team members (e.g., "Frontend Developer", "Researcher", "UI/UX Designer")
- **Skill Descriptions**: Add detailed expertise descriptions that AI agents use for task assignment
- Leaders can add/remove members and manage project settings
- Members can view projects and work on assigned tasks

### Task Management (Simplified Kanban Board)
- Create tasks with titles, detailed descriptions, due dates, and priorities (Low/Medium/High)
- Assign tasks to specific team members based on their skill badges
- **3-Column Kanban System**: To Do → In Progress → Done
- Drag-and-drop tasks between columns
- Each task shows assignee, due date, priority badge, and current status
- Task dependency tracking (tasks that depend on other tasks)
- Task completion reports with file attachments

### Integrated AI Assistant
- **Built-in AI Assistant**: Available throughout the app with two modes:
  - **RAG Mode**: Answers questions about using NexusConnect and provides guidance
  - **Agentic Mode**: Helps create complete projects with tasks and team assignments
- **AI-Powered Enhancements**: Automatically improves task descriptions, project descriptions, and conflict reports
- **Context-Aware**: Understands your current project, role, and permissions

### AI Agents & Automation
NexusConnect has six specialized AI agents that analyze your projects and provide insights:

1. **Bottleneck Agent** - Identifies tasks blocking progress and suggests solutions
2. **Step Generator** - Breaks down complex tasks into smaller, manageable steps
3. **Summary Agent** - Creates weekly progress summaries for the team
4. **Deadline Agent** - Monitors approaching deadlines and sends reminders
5. **Conflict Agent** - Detects and helps resolve team conflicts
6. **Drive Agent** - Analyzes Google Drive activity and document collaboration patterns

### GitHub Integration
- Connect your GitHub repository to automatically track and analyze repository activity
- **Commit Tracking**: View up to 50 most recent commits with authors, messages, and timestamps
- **Commit Activity Charts**: Visual 14-day commit frequency graph showing development patterns
- **Contributor Analytics**: See top 30 contributors with contribution counts and activity levels
- **Pull Request Monitoring**: Track up to 30 PRs with status (open/closed/merged), creation dates, and reviewers
- **Issue Tracking**: Monitor up to 30 non-PR issues with labels, states, and assignment
- **Branch Analysis**: View up to 20 branches with ahead/behind comparisons to default branch
- **Branch Status Dashboard**: Visual indicators showing if branches are ahead, behind, in-sync, or diverged
- **Repository Health Metrics**: At-a-glance statistics for open issues, open PRs, total commits, and contributors
- **README Health Check**: Automatic verification of README documentation existence
- **Real-time Updates**: Data refreshes every 15 minutes for up-to-date insights
- **Visual Dashboard**: Interactive charts, graphs, and metrics showing repository health and activity patterns

### Google Drive Integration
- Connect Google Drive to share project documents and resources
- **Drive Snapshot Monitor**: Tracks file activity, collaborations, and document updates
- File organization and version tracking
- Team collaboration analytics
- Document access patterns and editing frequency

### Connector Chat
- **Intelligent Chat Interface**: Ask natural language questions about your connected GitHub and Drive data
- **GitHub Queries**: Ask about commits, contributors, pull requests, issues, branch status, and repository health
- **Sample GitHub Questions**:
  - "Show me recent commits from the last week"
  - "Who are the top contributors to this repository?"
  - "What pull requests are currently open?"
  - "How many issues are still pending?"
  - "Which branches are ahead of main?"
  - "What's the activity level on this repository?"
- **Drive Queries**: Ask about document updates, collaboration patterns, and file organization
- **Context-Aware**: Responses are based on your actual project's connected data, not generic information
- **Real Data**: All answers come from your actual GitHub repository and Google Drive folder snapshots

### Broadcast System
- Leaders can send announcements to all project members
- Support for different broadcast types (announcements, reminders, updates)
- File attachments and rich text content
- Pinning important broadcasts to the top
- Read tracking to see who has viewed each broadcast
- Private "whispers" for one-on-one communication between team members

### Conflict Resolution
- Team members can raise conflicts when issues arise
- Private conflict threads visible only to project team
- AI-suggested resolution strategies
- Structured conflict workflow with review, feedback, and resolution stages
- Leaders can mark conflicts as resolved with detailed explanations

### Notifications & Communication
- Real-time notifications for: task assignments, deadline warnings, conflict updates, broadcasts, whispers
- Notification bell shows unread count with categorization
- Mark notifications as read individually or all at once
- Email notifications for critical updates (task assignments, approaching deadlines)

### Progress Analytics
- Visual progress dashboards for leaders and team members
- Task completion rates and velocity tracking
- Team member contribution metrics
- Deadline adherence analysis
- Project health status with color-coded indicators

## How To Guides

### Creating a Project (AI-Assisted)
1. Click the AI Assistant icon in the bottom right
2. Say "I want to create a new project" or "Help me set up a project"
3. The AI will guide you through providing: project name, description, deadline, team members, and initial tasks
4. **GitHub Integration**: The AI can suggest a GitHub repository URL if you mention using GitHub
5. Review the AI-generated project plan (includes GitHub repo if specified) and click "Create Project"
6. You'll be taken to your new project workspace where you can connect GitHub immediately

### Manual Project Creation
1. From the dashboard, click "+ New Project"
2. Fill in project name, description, GitHub URL (optional), and deadline
3. Click "Create Project"
4. Add team members from the Team tab
5. **Optional**: Connect GitHub repository in Settings → Connectors after creation

### Adding Team Members with Skill Badges
1. Go to your project workspace
2. Click "Team" in the sidebar
3. Click "Add Member"
4. Enter the member's username and select role (Leader or Member)
5. After adding, click "Edit Roles" to assign skill badges and descriptions
6. Set role badges (e.g., "Backend Developer") and skill descriptions (e.g., "Experienced with Node.js and PostgreSQL")

### Creating Tasks
1. In the project workspace, go to the Tasks tab
2. Click "+ New Task" in any column
3. Fill in task details: title, description, assignee, due date, priority
4. Use the AI enhancement button to improve your task description
5. Click "Create Task"
6. Drag tasks between To Do, In Progress, and Done columns as work progresses

### Using the AI Assistant
1. Click the AI Assistant icon (bottom right of any page)
2. **For questions**: Ask about features, how to do something, or get help
3. **For project creation**: Say "create a project" or "set up a project for [your project idea]"
4. **For task enhancement**: When creating a task, click the "✨ Enhance with AI" button
5. **For connector questions**: Go to Connectors → Monitor and use the chat panel

### Connecting GitHub
1. Go to Settings → Connectors
2. Click "Connect" next to GitHub
3. Authorize NexusConnect to access your repositories
4. Select which repository to connect to your project
5. View GitHub activity in the Connectors → Monitor page

### Connecting Google Drive
1. Go to Settings → Connectors  
2. Click "Connect" next to Google Drive
3. Authorize NexusConnect to access your Drive
4. Select which Drive folder to connect to your project
5. View Drive activity and documents in the Connectors → Monitor page

### Using Connector Chat
1. Go to Connectors → Monitor
2. Find the chat panel on the right side
3. Ask GitHub-related questions like:
   - "Show me the 10 most recent commits"
   - "Who has made the most contributions this month?"
   - "What pull requests are currently open and who created them?"
   - "How many issues are still unresolved?"
   - "Which branches are ahead of or behind the main branch?"
   - "What's the commit frequency for the last 2 weeks?"
   - "Who are the top 5 contributors by commits?"
   - "Show me all merged pull requests from last week"
   - "What's the status of branch 'feature/login' compared to main?"
4. Ask Drive-related questions like:
   - "What Drive documents were updated recently?"
   - "Which files are being collaborated on by multiple team members?"
   - "Show me documents modified in the last 7 days"
   - "What's the most active document in our Drive folder?"

### Sending a Broadcast
1. Leaders: Click the megaphone icon in the top right of any project page
2. Select broadcast type (announcement, reminder, update)
3. Type your message and add attachments if needed
4. Optionally pin the broadcast to keep it at the top
5. Click "Send Broadcast" - it goes to all project members

### Raising a Conflict
1. In the project workspace, go to the "Conflicts" tab
2. Click "Raise Conflict"
3. Describe the issue clearly and objectively
4. Use the AI enhancement button to improve your description
5. Click "Submit" - the conflict will be visible to all team members

### Running AI Agents
1. Go to the "AI Insights" tab in your project
2. Each agent has an "Activate" or "Run Analysis" button
3. Click to run the agent - they analyze your project and provide insights
4. Review the agent's suggestions and apply them if helpful
5. Some agents run automatically (like Deadline Agent for approaching deadlines)

## Permissions Summary

### Leaders Can:
- Edit all project settings and details
- Add/remove team members and assign skill badges
- Create, edit, assign, and delete tasks
- Send broadcasts and pin them
- Resolve conflicts and manage conflict workflow
- Run all AI agents
- Connect and manage GitHub/Drive integrations
- Everything members can do

### Members Can:
- View project details and progress
- Update task status (move between To Do, In Progress, Done)
- Raise conflicts and participate in conflict resolution
- View and respond to broadcasts
- Send and receive whispers (private messages)
- View AI agent results and insights
- Use connector chat to ask about project data
- Update their task completion reports with descriptions and file attachments

## Kanban System Details
- **To Do**: Tasks that haven't been started yet
- **In Progress**: Tasks currently being worked on  
- **Done**: Completed tasks (can include completion reports)

Note: The system uses these 3 status values: 'todo', 'in_progress', 'done'

## AI Assistant Capabilities
The built-in AI Assistant can:
- Answer questions about using NexusConnect features
- Help create complete project plans with tasks and team assignments
- Enhance task, project, and conflict descriptions
- Guide you through project setup step-by-step
- Provide context-aware help based on your current page and role
- Answer questions about your connected GitHub and Drive data (via Connector Chat)

## Troubleshooting

### Can't see a project?
- Make sure you're logged in with the correct account
- Check if you were removed from the project by a leader
- Refresh the page or try logging out and back in

### Task not updating or dragging?
- Ensure you have permission to edit the task (Members can only update status)
- Try refreshing the page
- Check your internet connection
- Make sure you're dragging to a valid column (To Do, In Progress, or Done)

### AI agent not working?
- Some agents require certain conditions (like having tasks with dependencies for Bottleneck Agent)
- Try again in a few minutes
- Check if you have the necessary permissions (some agents are leader-only)
- Contact support if the issue persists

### Connectors not showing data?
- Make sure you've connected GitHub/Drive during project setup
- Check if you've selected the correct repository/Drive folder for your project
- Some data may take a few minutes to sync initially
- Try refreshing the connector data from the Monitor page

### GitHub data seems incomplete?
- **Data Limits**: NexusConnect shows up to 50 recent commits, 30 contributors, 30 PRs, 30 issues, and 20 branches
- **Rate Limiting**: GitHub data is fetched through the app's authenticated backend token, so connected repos use higher token-based limits than the public unauthenticated API
- **Private Repos**: Ensure your GitHub token has access to private repositories if applicable
- **Cache Timing**: GitHub data refreshes every 15 minutes - click "Refresh Now" for immediate updates

### AI Assistant not responding?
- Check your internet connection
- Ensure you have an active session
- Try refreshing the page
- The assistant may be rate-limited - wait a moment and try again

## Need More Help?
Use the AI Assistant for immediate help with any NexusConnect feature. For technical issues or bug reports, contact the NexusConnect support team.
`;
