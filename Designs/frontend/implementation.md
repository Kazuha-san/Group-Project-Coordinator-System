# ProjectSync React Vite Implementation Plan

This plan details the process of converting the 14 individual HTML mockups located in the `stitch` directory into a cohesive, functional single-page React application using Vite, Tailwind CSS, and React Router.

## User Review Required

> [!IMPORTANT]
> I propose creating the new React application in a directory named `frontend` inside `c:\Users\hp\Downloads\ProjectSync`. Is this location acceptable, or would you prefer a different directory name (e.g., `app`, `web`, or initialize directly in the root)?

> [!WARNING]
> The current HTML mockups use Tailwind via CDN. I will install Tailwind CSS natively via npm and migrate the custom theme config (colors, fonts, spacing) into `tailwind.config.js` for better performance and maintainability.

## Proposed Changes

### Phase 1: Project Initialization & Global Setup
1. Initialize a new React project using Vite (`npx create-vite@latest frontend --template react`).
2. Install dependencies: `react-router-dom`, `tailwindcss`, `postcss`, `autoprefixer`.
3. Set up Tailwind configuration (`tailwind.config.js` and `index.css`) by extracting the custom colors, border radii, spacing, fonts, and font sizes from the HTML `<script id="tailwind-config">` blocks.
4. Update `index.html` to include Google Fonts (Inter, Literata) and Material Symbols Outlined.

### Phase 2: Core Components & Layouts
Extract shared UI elements into reusable components:
- **Layouts**: 
  - `AuthLayout` (for Login/Signup)
  - `DashboardLayout` (includes the Sidebar and TopNavBar, used by all other pages)
- **Shared Components**:
  - `Sidebar` (Navigation)
  - `TopNavBar` (Header with search, notifications, profile)
  - `Modal` (Base wrapper for popup interactions)
  - `AIAssistantPulse` (The floating AI chat component to be included in the DashboardLayout)

### Phase 3: Page Implementation
Create React components for each specific view and integrate the HTML structures:
- **Auth**: `Login.jsx`, `NewUserSetup.jsx`
- **Dashboards**: `CoordinatorDashboard.jsx`, `PersonalProgress.jsx`
- **Execution**: `KanbanBoard.jsx`, `ProjectTimeline.jsx` (Progress visual overview)
- **Team & Dev**: `TeamManagement.jsx`, `GithubMonitoring.jsx`
- **Conflicts**: `ConflictFeed.jsx`, `ConflictDetails.jsx`

### Phase 4: Modals & Overlays
Implement the interactive forms as controlled modals:
- `CreateTaskModal.jsx`
- `CreateProjectWizard.jsx` (Combining Step 1 and Step 2)

### Phase 5: Routing Configuration
Set up `App.jsx` with `react-router-dom` to link all pages together, creating a seamless flow:
- `/` -> Login
- `/setup` -> New User Setup
- `/dashboard` -> Coordinator Dashboard
- `/kanban` -> Kanban Board
- `/team` -> Team Management
- `/progress` -> Personal Progress
- `/timeline` -> Project Timeline
- `/github` -> GitHub Monitoring
- `/conflicts` -> Conflict Feed
- `/conflicts/:id` -> Conflict Details

## Verification Plan

### Automated Tests
- Run `npm run build` to ensure the project bundles successfully without errors.

### Manual Verification
- Start the Vite dev server (`npm run dev`).
- Navigate through all routes to ensure the UI renders correctly and matches the original HTML mockups perfectly.
- Verify that Tailwind custom colors and fonts are applied globally.
- Verify that the layout components (Sidebar, TopNavBar) display consistently across all dashboard pages.
