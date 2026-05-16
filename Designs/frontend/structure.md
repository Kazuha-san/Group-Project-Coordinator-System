frontend/
├── index.html              ← Google Fonts + Material Symbols
├── vite.config.js          ← Tailwind v4 Vite plugin
└── src/
    ├── main.jsx
    ├── App.jsx              ← React Router (10 routes)
    ├── index.css            ← Tailwind @theme + custom classes
    ├── components/
    │   ├── DashboardLayout.jsx   ← Sidebar + TopBar + AI button
    │   ├── AIAssistantPulse.jsx  ← Floating AI chat panel
    │   ├── CreateTaskModal.jsx   ← Task creation modal
    │   └── CreateProjectWizard.jsx ← 2-step project wizard
    └── pages/
        ├── Login.jsx
        ├── NewUserSetup.jsx
        ├── CoordinatorDashboard.jsx
        ├── KanbanBoard.jsx
        ├── ProjectTimeline.jsx
        ├── TeamManagement.jsx
        ├── PersonalProgress.jsx
        ├── GithubMonitoring.jsx
        ├── ConflictFeed.jsx
        └── ConflictDetails.jsx
