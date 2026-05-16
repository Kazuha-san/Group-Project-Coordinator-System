# Design Guide — Google Stitch & Frontend Handoff

## Your Role on the Team

You are responsible for how the entire app looks and feels.
Your work touches every teammate's code — so this guide exists to make sure
your designs make the app better without breaking anyone's logic.

Read this fully before opening Stitch.

---

## The Golden Rule

**Design the shell. Never touch the logic.**

Stitch generates component code. That code is a starting point, not the final product.
Your job is to define how things look — colors, layout, spacing, typography.
Not how they work — no data fetching, no state, no API calls.

---

## The Three Phases of Your Work

### Phase 1 — Design Everything in Stitch First
Do this NOW while teammates are still building their features.
This is your free window — no code exists yet to break.

Design every screen as a mockup in Stitch:
- Get the full visual system locked in first (colors, fonts, spacing, components)
- Then design each screen in order (see Screen List below)
- Get team lead approval on the overall look before exporting any code

### Phase 2 — Hand Off Clean Code to Teammates
When Stitch generates component code, before sending it to a teammate:
1. Strip out all dummy/hardcoded data
2. Remove any logic (useState, useEffect, fetch calls)
3. Keep only the JSX structure and Tailwind CSS classes
4. Hand over a pure visual shell — the teammate plugs in the real data

### Phase 3 — Updating Existing Components
When a teammate already has working code and you need to style it:
1. Never replace their file entirely
2. Only touch `className` attributes — nothing else
3. Never touch props, state, hooks, or function names
4. If the HTML structure needs to change (extra div, different layout) — ask the teammate first, don't just change it

---

## What Clean Handoff Code Looks Like

### ✅ Correct — structure and styles only:
```jsx
export function TaskCard({ task, onRaiseConflict }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
      <p className="font-semibold text-slate-800">{task.title}</p>
      <p className="text-sm text-slate-400">{task.due_date}</p>
      <button
        onClick={onRaiseConflict}
        className="text-xs text-red-500 mt-2 hover:text-red-700"
      >
        Raise Conflict
      </button>
    </div>
  )
}
```

### ❌ Wrong — logic mixed into the design:
```jsx
export function TaskCard() {
  const [tasks, setTasks] = useState([])

  useEffect(() => {
    fetch('/api/tasks').then(res => res.json()).then(setTasks)
  }, [])

  return <div>...</div>
}
```

If Stitch generates something like the wrong example, delete everything
except the return statement and the Tailwind classes before handing it over.

---

## Step 1 — Lock the Design System First (Do This Before Any Screens)

The most important thing you will do is define the shared design tokens.
Every teammate's component will use these — if you change a color here, it updates everywhere.

Create this file and commit it to the dev branch before anything else:

### File: `frontend/src/lib/styles.js`

```js
// Shared design tokens
// Import and use these instead of writing Tailwind classes from memory
// If you want to change a color or style — change it here only

export const styles = {

  // Cards
  card: "bg-white rounded-lg border border-slate-200 shadow-sm p-4",
  cardHover: "bg-white rounded-lg border border-slate-200 shadow-sm p-4 hover:shadow-md transition-shadow cursor-pointer",

  // Buttons
  button: {
    primary:   "bg-indigo-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50",
    secondary: "bg-white border border-slate-300 text-slate-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-50 transition-colors",
    danger:    "bg-red-50 text-red-600 border border-red-200 rounded-lg px-4 py-2 text-sm font-medium hover:bg-red-100 transition-colors",
    ghost:     "text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg px-3 py-2 text-sm transition-colors",
  },

  // Badges — role
  badge: {
    leader:      "bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-0.5 rounded-full",
    member:      "bg-slate-100 text-slate-600 text-xs font-medium px-2.5 py-0.5 rounded-full",
  },

  // Badges — task status
  status: {
    todo:        "bg-slate-100 text-slate-600 text-xs font-medium px-2.5 py-0.5 rounded-full",
    in_progress: "bg-blue-100 text-blue-700 text-xs font-medium px-2.5 py-0.5 rounded-full",
    done:        "bg-green-100 text-green-700 text-xs font-medium px-2.5 py-0.5 rounded-full",
  },

  // Badges — conflict severity
  severity: {
    minor:   "bg-amber-100 text-amber-700 text-xs font-medium px-2.5 py-0.5 rounded-full border border-amber-200",
    serious: "bg-red-100 text-red-700 text-xs font-medium px-2.5 py-0.5 rounded-full border border-red-200",
  },

  // Badges — conflict status
  conflictStatus: {
    open:          "bg-red-100 text-red-700 text-xs font-medium px-2.5 py-0.5 rounded-full",
    in_discussion: "bg-amber-100 text-amber-700 text-xs font-medium px-2.5 py-0.5 rounded-full",
    resolved:      "bg-green-100 text-green-700 text-xs font-medium px-2.5 py-0.5 rounded-full",
  },

  // Form inputs
  input:    "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
  textarea: "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none",
  label:    "block text-sm font-medium text-slate-700 mb-1",

  // Modals
  modalOverlay: "fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4",
  modalCard:    "bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md",

  // Page layout
  page:     "min-h-screen bg-slate-50",
  section:  "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8",

  // AI / assistant panels
  aiPanel:  "bg-indigo-50 border border-indigo-100 rounded-xl p-4",
  aiLabel:  "text-xs font-medium text-indigo-500 uppercase tracking-wide mb-2",
}
```

**How teammates use this:**
```jsx
import { styles } from '@/lib/styles'

<button className={styles.button.primary}>Submit</button>
<div className={styles.card}>...</div>
<span className={styles.status.in_progress}>In Progress</span>
```

---

## Step 2 — Design These Screens in This Order

Design them in Stitch in this order. Earlier screens inform later ones.

### 1. Dashboard Shell (design first — everyone's work lives inside this)
- Top navigation bar: app logo, project name, user avatar, notifications bell
- Left sidebar: nav links (Dashboard, Tasks, Team, Progress, Conflicts, GitHub)
- Main content area (empty — just the container)
- Active nav item highlighted state

### 2. Task Kanban Board
- Three columns: To Do / In Progress / Done
- Column header with task count badge
- Task card: assignee avatar, title, due date, status badge, "Raise Conflict" button
- Overdue date shown in red
- Dragging state: card lifts with shadow, origin becomes faded
- "Create Task" button (top right of board)
- Filter bar above board: member dropdown, status filter, due date filter

### 3. Create Task Modal
- Modal overlay
- Form: title input, description textarea, assign to dropdown, due date picker
- Submit button with loading state
- Inline field validation errors

### 4. Project Creation Modal
- Form: project name, description, GitHub repo URL, deadline date picker
- Clean step-by-step feel if possible (not one long form)

### 5. Team Management Panel
- Member list: avatar, name, email, GitHub username, role badge
- Leader actions: Transfer Leader button, Remove Member button (right side of each row)
- "Invite Member" button at top
- Invite modal: search input, user result card, "Add to Project" button

### 6. Progress Monitor — Global (Leader View)
- Overall project progress bar (full width, gradient fill)
- Days remaining indicator (red if deadline close)
- Member contribution cards grid: avatar, name, circular progress ring, task count, GitHub stats, combined score bar
- "Inactive" warning badge on members with no recent commits
- Activity timeline at bottom

### 7. Progress Monitor — Local (Member View)
- Personal hero section: large circular progress, their task count, their commits, their score
- Their open tasks list (to do + in progress only)
- Team comparison bar chart: all members' scores, current user highlighted

### 8. GitHub Panel
- Commit heatmap (7-day grid per member)
- PR status list
- Open issues count
- Documentation health indicator (green check / red warning)
- "Last updated X minutes ago" + Refresh button

### 9. Conflict Feed
- List of conflict cards: severity badge, type tag, raised by, against, task name, time ago, status badge
- Leader sees all; member sees only theirs
- "View Details" button on each card
- Empty state: friendly message

### 10. Conflict Detail Page
- Conflict summary section: type, severity, who raised it, original description in blockquote
- AI Resolution Panel: neutral summary (italic, grey) + three suggestion cards with "Apply This" button
- Leader Action Panel: action dropdown, note textarea, submit button
- Audit trail: timeline of actions taken
- Clarification thread: minimal private message thread at bottom

### 11. AI Assistant Bubble
- Floating button: bottom-right corner, indigo-to-purple gradient, sparkle icon
- Expanded chat panel: 380px wide, messages list, input bar at bottom
- User messages: right-aligned, indigo bubble
- Assistant messages: left-aligned, white bubble with border
- Confirmation card: amber toned, two action buttons (Cancel / Confirm & Execute)
- Typing indicator: three animated dots

---

## Color Palette Reference

Use these consistently across all screens:

| Purpose | Tailwind Class | Use For |
|---|---|---|
| Primary action | `indigo-600` | Main buttons, links, focus rings |
| Primary hover | `indigo-700` | Hover state on primary buttons |
| AI / assistant | `indigo-50` + `indigo-100` | AI panels, assistant bubble |
| Background | `slate-50` | Page background |
| Card background | `white` | All cards and panels |
| Border | `slate-200` | Card borders, dividers |
| Body text | `slate-800` | Main readable text |
| Secondary text | `slate-500` | Captions, timestamps, labels |
| Success / done | `green-100` + `green-700` | Done badges, resolved status |
| Warning / progress | `blue-100` + `blue-700` | In progress badges |
| Inactive / todo | `slate-100` + `slate-600` | Todo badges, neutral states |
| Danger / serious | `red-100` + `red-700` | Serious conflicts, overdue dates |
| Caution / minor | `amber-100` + `amber-700` | Minor conflicts, warnings |
| Leader badge | `amber-100` + `amber-800` | Leader role badge |

---

## Typography Reference

```
Page titles:       text-2xl font-bold text-slate-800
Section headers:   text-lg font-semibold text-slate-800
Card titles:       text-sm font-semibold text-slate-800
Body text:         text-sm text-slate-600
Captions:          text-xs text-slate-400
Labels:            text-xs font-medium text-slate-500 uppercase tracking-wide
```

---

## Spacing & Shape Reference

```
Cards:             rounded-lg (8px)
Modals:            rounded-2xl (16px)
Buttons:           rounded-lg (8px)
Badges:            rounded-full
Avatars:           rounded-full, sizes: w-8 h-8 (small) w-10 h-10 (medium)
Card padding:      p-4 or p-6
Section gaps:      gap-4 or gap-6
Shadow — default:  shadow-sm
Shadow — hover:    shadow-md
Shadow — modal:    shadow-2xl
```

---

## What Goes to GitHub

| Item | Goes to GitHub? |
|---|---|
| `frontend/src/lib/styles.js` | ✅ Yes — commit this first |
| Stitch design files | ✅ Yes — export and commit |
| Clean component shells | ✅ Yes — after stripping logic |
| Stitch-generated code with dummy data | ❌ No — clean it first |

---

## Common Mistakes to Avoid

**Hardcoding data in components**
→ Never put real names, numbers, or text inside JSX. Use props instead.
`<p>{task.title}</p>` not `<p>Fix the login bug</p>`

**Using custom CSS instead of Tailwind**
→ The team agreed on Tailwind only. No `.css` files, no inline `style={{}}`.

**Changing a component's props or function signature**
→ If you rename a prop, the teammate's logic breaks silently. Don't touch props.

**Designing screens that don't match the feature specs**
→ Check with the team lead before adding UI elements that aren't in the feature list.
Extra buttons that don't connect to anything will confuse the demo.

**Making the AI panel look like a normal panel**
→ The AI sections (assistant bubble, conflict suggestions, bottleneck alerts)
should feel visually distinct — use the indigo tones so users know it's AI-powered.

---

## Quick Reference Checklist

Before handing any code to a teammate, check:
- [ ] No hardcoded data — all values come from props
- [ ] No useState, useEffect, fetch, or any logic
- [ ] All classes are from `styles.js` or standard Tailwind
- [ ] No inline `style={{}}` anywhere
- [ ] Props match what the teammate's component already expects
- [ ] Tested that it renders without errors (even with empty/undefined props)
