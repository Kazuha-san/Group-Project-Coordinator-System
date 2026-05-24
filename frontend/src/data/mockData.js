// Mock data for development — all data should come from backend API in production

export const currentUser = {
  id: 'user-1',
  name: 'Dr. Alan Grant',
  email: 'alan.grant@university.edu',
  username: 'dr.alan_grant',
  github: '@alan-grant-dev',
  initials: 'AG',
  role: 'coordinator',
  avatar: null,
}

export const teamMembers = [
  { id: 'user-1', name: 'Dr. Alan Grant', email: 'alan.grant@university.edu', github: '@alan-grant-dev', role: 'Project Leader', initials: 'AG', isLeader: true },
  { id: 'user-2', name: 'Sarah Jenkins', email: 's.jenkins@academic.edu', github: '@sarahj-research', role: 'Researcher', initials: 'SJ', isLeader: false },
  { id: 'user-3', name: 'Michael Rodriguez', email: 'm.rodriguez@student.edu', github: '@mrod-dev', role: 'Developer', initials: 'MR', isLeader: false },
  { id: 'user-4', name: 'David Chen', email: 'd.chen@student.edu', github: '@davidchen-data', role: 'Data Analyst', initials: 'DC', isLeader: false },
  { id: 'user-5', name: 'Elena Rodriguez', email: 'e.rodriguez@student.edu', github: '@elena-ux', role: 'UX Specialist', initials: 'ER', isLeader: false },
]

export const yourProjects = [
  {
    id: 'proj-1',
    name: 'Luminous Dashboard',
    description: 'Designing and implementing beautiful layouts, visual progress tracking, and key AI coordination features.',
    progress: 68,
    tasksCompleted: 12,
    totalTasks: 18,
    owner: { name: 'Dr. Alan Grant', initials: 'AG', color: '#4f46e5' },
    members: 3,
    deadline: '2026-06-30',
    githubUrl: 'https://github.com/alan-grant/luminous-dashboard',
    role: 'leader',
  },
  {
    id: 'proj-2',
    name: 'Research Paper Collaboration',
    description: 'Joint authorship on distributed systems survey. Chapter drafts, citations, and peer review cycles.',
    progress: 37,
    tasksCompleted: 3,
    totalTasks: 8,
    owner: { name: 'Aryan Kapoor', initials: 'AK', color: '#4f46e5' },
    members: 5,
    deadline: '2026-07-12',
    githubUrl: 'https://github.com/aryan-k/research-collab',
    role: 'leader',
  },
]

export const assignedProjects = [
  {
    id: 'proj-3',
    name: 'Nebula AI Agent',
    description: 'Orchestrating Gemini 2.5-powered bottleneck, deadline tracking, and email digest agents.',
    progress: 0,
    tasksCompleted: 0,
    totalTasks: 1,
    owner: { name: 'Sarah Chen', initials: 'SC', color: '#0d9488' },
    members: 2,
    deadline: '2026-07-15',
    githubUrl: 'https://github.com/sarah-chen/nebula-ai',
    role: 'member',
  },
  {
    id: 'proj-4',
    name: 'Analytics Dashboard',
    description: 'Real-time academic performance dashboard for heads of department with drill-down reports.',
    progress: 22,
    tasksCompleted: 2,
    totalTasks: 9,
    owner: { name: 'Vikram Nair', initials: 'VN', color: '#7c3aed' },
    members: 4,
    deadline: '2026-09-01',
    githubUrl: 'https://github.com/vikram-n/analytics-dash',
    role: 'member',
  },
]

export const kanbanColumns = [
  {
    id: 'todo', title: 'To Do',
    tasks: [
      { id: 't1', tag: 'Research', tagColor: 'bg-[#d5e3fc] text-[#57657a]', title: 'Compile literature review on hybrid learning models', due: '2026-06-12', assignee: 'SJ', assigneeId: 'user-2', priority: 'medium', hasConflict: true },
      { id: 't2', tag: 'Setup', tagColor: 'bg-[#a44100] text-[#ffd2be]', title: 'Provision staging server for new dashboard', due: '2026-06-15', assignee: 'MR', assigneeId: 'user-3', priority: 'high', hasConflict: false },
      { id: 't3', tag: 'Design', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Create wireframes for mobile navigation flow', due: '2026-06-18', assignee: 'ER', assigneeId: 'user-5', priority: 'low', hasConflict: false },
      { id: 't4', tag: 'Docs', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Update API documentation for v2 endpoints', due: '2026-06-22', assignee: 'DC', assigneeId: 'user-4', priority: 'medium', hasConflict: false },
    ]
  },
  {
    id: 'in_progress', title: 'In Progress',
    tasks: [
      { id: 't5', tag: 'Evaluation', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Draft mid-term assessment criteria matrix', due: '2026-06-01', assignee: 'SJ', assigneeId: 'user-2', priority: 'high', hasConflict: true, overdue: true },
      { id: 't6', tag: 'Backend', tagColor: 'bg-[#d5e3fc] text-[#57657a]', title: 'Implement JWT authentication module', due: '2026-06-16', assignee: 'MR', assigneeId: 'user-3', priority: 'high', hasConflict: false },
    ]
  },
  {
    id: 'done', title: 'Done',
    tasks: [
      { id: 't7', tag: 'Planning', tagColor: 'bg-[#dae2fd] text-[#464555]', title: 'Finalize syllabus structure for Fall semester', due: '2026-05-01', assignee: 'SJ', assigneeId: 'user-2', priority: 'medium', hasConflict: false, done: true },
      { id: 't8', tag: 'Research', tagColor: 'bg-[#d5e3fc] text-[#57657a]', title: 'Submit ethics review board application', due: '2026-04-28', assignee: 'DC', assigneeId: 'user-4', priority: 'low', hasConflict: false, done: true },
    ]
  },
]

export const conflicts = [
  {
    id: 'c1', severity: 'Critical Block', severityColor: 'bg-[#ffdad6] text-[#93000a]', severityIcon: 'error',
    barColor: 'bg-[#ba1a1a]', tag: 'Resource Allocation', time: '2 hours ago',
    person1: { name: 'Sarah J.', initials: 'SJ' }, person2: { name: 'David M.', initials: 'DM' },
    icon: 'sync_problem', iconStyle: 'solid',
    title: 'Spectrometer Scheduling Overlap',
    desc: 'Both teams have booked Equipment A4 for the final synthesis phase.',
    status: 'open',
  },
  {
    id: 'c2', severity: 'Minor Delay', severityColor: 'bg-[#ffdbcc] text-[#7b2f00]', severityIcon: 'warning',
    barColor: 'bg-[#a44100]', tag: 'Deliverables', time: 'Yesterday, 4:15 PM',
    person1: { name: 'Elena K.', initials: 'EK' }, person2: { name: 'Group 4', initials: 'G4' },
    icon: 'arrow_forward', iconStyle: 'dashed',
    title: 'Literature Review Submission Late',
    desc: 'Awaiting Section 3 from Elena to compile the final document.',
    status: 'in_discussion',
  },
]

export const heatmapData = [
  { name: 'Sarah', days: [0,2,4,1,3,0,2], total: 29 },
  { name: 'David', days: [1,1,0,2,2,1,0], total: 13 },
  { name: 'Marcus', days: [3,4,2,1,0,0,0], total: 30 },
  { name: 'Elena', days: [0,0,1,2,4,3,1], total: 34 },
]

export const pullRequests = [
  { title: 'Implement JWT Authentication', author: 'Elena', status: 'Open', statusColor: 'bg-[#d5e3fc] text-[#0052cc]', dot: 'bg-[#0052cc]', updated: '2 hrs ago' },
  { title: 'Refactor Data Pipeline for ML Model', author: 'Marcus', status: 'Merged', statusColor: 'bg-[#f3e8ff] text-[#6b21a8] border border-[#e9d5ff]', icon: 'done_all', updated: 'Yesterday' },
  { title: 'Draft: Initial Setup for Webhooks', author: 'David', status: 'Closed', statusColor: 'bg-[#e2e7ff] text-[#464555] border border-[#c7c4d8]', icon: 'block', updated: '3 days ago', strikethrough: true },
]

export const timelineMembers = [
  { name: 'Sarah Chen', role: 'Backend Lead', initials: 'SC', pct: 90, stroke: '#4f46e5', offset: 28, status: '90% Tasks Complete', statusColor: 'bg-[#eaedff] text-[#464555]' },
  { name: 'Marcus Johnson', role: 'Data Analyst', initials: 'MJ', pct: 60, stroke: '#a44100', offset: 113, status: 'Blocked: API Access', statusColor: 'bg-[#a44100]/10 text-[#a44100]', blocked: true },
  { name: 'Elena Rodriguez', role: 'UX Specialist', initials: 'ER', pct: 75, stroke: '#3525cd', offset: 70, status: '75% Tasks Complete', statusColor: 'bg-[#eaedff] text-[#464555]' },
]

export const activityTimeline = [
  { icon: 'check_circle', iconBg: 'bg-[#e2dfff] text-[#4f46e5]', title: 'Schema Finalized', time: '2 hours ago', desc: 'Sarah Chen approved the final v2 schema for the student records database.', urgent: false },
  { icon: 'comment', iconBg: 'bg-[#eaedff] text-[#464555]', title: 'Design Review Notes', time: 'Yesterday', desc: 'Elena added 3 comments regarding the accessibility of the new data tables.', urgent: false },
  { icon: 'report_problem', iconBg: 'bg-[#ffdad6] text-[#93000a]', title: 'API Blocker Reported', time: 'Yesterday', desc: 'Marcus Johnson reported authentication issues with the legacy grading API.', urgent: true },
]

export const dashboardStats = {
  tasksCompleted: 42,
  activeBlockers: 3,
  commitsThisWeek: 128,
  overallProgress: 68,
  frontendProgress: 85,
  backendProgress: 42,
}

export const upcomingDeadlines = [
  { month: 'Jun', day: '12', title: 'Database Schema Final', team: 'Backend Team', urgent: true },
  { month: 'Jun', day: '15', title: 'UI Mockups v2', team: 'Design Team', urgent: false },
  { month: 'Jun', day: '20', title: 'Mid-term Review', team: 'All Teams', urgent: false },
]

export const notifications = [
  { id: 'n1', type: 'conflict', title: 'New conflict raised', desc: 'Sarah vs David — Resource Allocation', time: '2 min ago', read: false },
  { id: 'n2', type: 'task', title: 'Task assigned to you', desc: 'Implement JWT authentication module', time: '1 hr ago', read: false },
  { id: 'n3', type: 'github', title: 'PR merged', desc: 'Refactor Data Pipeline merged by Marcus', time: '3 hrs ago', read: true },
  { id: 'n4', type: 'deadline', title: 'Deadline approaching', desc: 'Database Schema Final — 2 days left', time: 'Yesterday', read: true },
]

export const assignedTasks = [
  { id: 'at1', title: 'Implement Authentication Flow', desc: 'Integrate OAuth2 with the new backend service.', priority: 'High', priorityColor: 'bg-[#ffdad6] text-[#93000a]', status: 'In Progress', statusDot: 'bg-[#3525cd]', dueDate: '2026-06-15', assignee: 'SJ', progress: 65 },
  { id: 'at2', title: 'Update User Schema', desc: 'Add new fields for user preferences.', priority: 'Medium', priorityColor: 'bg-[#dae2fd] text-[#464555]', status: 'To Do', statusDot: 'bg-[#777587]', dueDate: '2026-06-20', assignee: 'SJ', progress: 0 },
  { id: 'at3', title: 'Refactor Dashboard CSS', desc: 'Migrate legacy styles to Tailwind utility classes.', priority: 'Low', priorityColor: 'bg-[#dae2fd] text-[#464555]', status: 'In Progress', statusDot: 'bg-[#3525cd]', dueDate: '2026-06-25', assignee: 'SJ', progress: 30 },
]

export const teamPerformance = [
  { name: 'David C.', score: 75, isMe: false },
  { name: 'Sarah J.', score: 88, isMe: true },
  { name: 'Marcus C.', score: 82, isMe: false },
  { name: 'Elena R.', score: 91, isMe: false },
]
