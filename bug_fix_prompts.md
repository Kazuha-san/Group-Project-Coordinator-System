# Bug Fix Prompts for Coding Assistants

---

## BUG 1 — Notifications send everyone to the leader dashboard

**Root cause (confirmed by code inspection):**

In `backend/app/agents/summary.py` around line 769, `send_notification_to_team()` is called with a hardcoded link of `/project/{project_id}/leader/overview`. This sends the SAME notification with a LEADER link to ALL project members. When a member clicks it, React Router navigates them straight to the leader dashboard because there is no role guard on the route — `ProtectedRoute` only checks `isLoggedIn`, not role.

The same bug exists in `backend/app/agents/bottleneck.py` line 255 which links all members to `/project/{project_id}/leader/insights`.

**What needs to change:**

### File 1: `backend/app/agents/summary.py`

Find the block near line 769 that reads:
```python
asyncio.create_task(send_notification_to_team(
    project_id=project_id,
    type="summary_ready",
    title="Daily project summary is ready",
    message=(summary[:100] + "...") if len(summary) > 100 else summary,
    link=f"/project/{project_id}/leader/overview",
))
```

Replace it with TWO separate notifications — one to the leader with the leader link, one to members (non-leaders) with the team link. You have the `members_rows` variable already fetched at line 496:
```python
members_rows = members_res.data or []  # each has .user_id and .role
```

Replace the single `send_notification_to_team` call with:
```python
# Send role-appropriate notification to each member
for member_row in members_rows:
    member_user_id = member_row.get("user_id")
    member_role = member_row.get("role", "member")
    if not member_user_id:
        continue
    if member_role == "leader":
        link = f"/project/{project_id}/leader/overview"
    else:
        link = f"/project/{project_id}/team/overview"
    asyncio.create_task(send_notification(
        user_id=member_user_id,
        type="summary_ready",
        title="Daily project summary is ready",
        message=(summary[:100] + "...") if len(summary) > 100 else summary,
        project_id=project_id,
        link=link,
    ))
```

Make sure `send_notification` is imported at the top of the file. It's in `app.core.notifications` alongside `send_notification_to_team`.

### File 2: `backend/app/agents/bottleneck.py`

Find the block around line 255:
```python
link=f"/project/{project_id}/leader/insights",
```

This is inside a `send_notification_to_team(...)` call for `bottleneck_found`. Do the same role-based split. Fetch member roles from the `project_members` table (same query pattern as summary.py line 496) and send per-user notifications with:
- leader → `/project/{project_id}/leader/insights`
- member → `/project/{project_id}/team/overview`

### File 3: `frontend/src/App.jsx`

Add a role guard to the leader route so even if a bad link gets through, a member can't access it. The `LeaderDashboard` component should check if the current user is actually the leader of the active project and redirect otherwise.

Inside `LeaderDashboard.jsx`, at the top of the component before any render, add:
```jsx
const { user, yourProjects, activeProjectId } = useApp()
const currentProject = yourProjects.find(p => p.id === projectId)

// If project exists but user is not the leader, redirect to team dashboard
if (currentProject && currentProject.leader_id !== user?.id) {
  return <Navigate to={`/project/${projectId}/team/overview`} replace />
}
```

This is a defense-in-depth guard — even if a bad notification link reaches a member, they'll be redirected.

---

## BUG 2 — Cooldown timer shared across accounts (localStorage keyed without userId)

**Root cause (confirmed by code inspection):**

`frontend/src/lib/cooldown.js` — the key for localStorage is:
```js
const key = `nexus_cooldown_${agentType}_${projectId}`
```

There is NO user ID in this key. So if two users log into the app on the same browser (even switching accounts), they share the cooldown state.

**What needs to change:**

### File: `frontend/src/lib/cooldown.js`

Change ALL three functions: `isCoolingDown`, `setCooldown`, and `timeRemaining`.

Add `userId` as a third parameter to each function and include it in the key:

```js
// BEFORE
export function isCoolingDown(agentType, projectId) {
  if (!agentType || !projectId) return false
  const key = `nexus_cooldown_${agentType}_${projectId}`
  ...
}

// AFTER
export function isCoolingDown(agentType, projectId, userId) {
  if (!agentType || !projectId) return false
  const key = `nexus_cooldown_${agentType}_${projectId}_${userId || 'unknown'}`
  ...
}
```

Apply the same change to `setCooldown(agentType, projectId, userId)` and `timeRemaining(agentType, projectId, userId)`.

### Update all call sites

Search the codebase for every call to `isCoolingDown(`, `setCooldown(`, `timeRemaining(` and `formatCooldown(`. Pass the current user's ID as the third argument. The user ID is available from `useApp()` → `user?.id` in React components, and from the auth token in any context that already has it.

The most important call sites are in:
- `frontend/src/pages/team/TaskBuddy.jsx`
- `frontend/src/components/ai/TaskAssistantPanel.jsx`
- `frontend/src/components/ai/ContextToChecklist.jsx`
- Any page that renders a cooldown timer for AI features

In each of those files, wherever `isCoolingDown(agentType, projectId)` is called, change it to `isCoolingDown(agentType, projectId, user?.id)` — and `user` comes from `const { user } = useApp()`.

---

## BUG 5 — `Cannot read properties of undefined (reading 'initials')` on hard reload

**Root cause (confirmed by code inspection):**

In `frontend/src/contexts/AppContext.jsx`, the `normalizeProject()` function builds an `owner` object:
```js
owner: project.owner ?? {
  name: ownerName,
  initials: getInitials(ownerName),
  color: '#4f46e5',
},
```

On a hard page reload, the component using `project.owner.initials` renders BEFORE the async project data fully resolves. At that point `project` itself might be defined (it came from a stale cache or partial state) but `project.owner` is `undefined` because `normalizeProject` hasn't run yet or ran with incomplete `project_members` data. Accessing `.initials` on `undefined` crashes React.

There are TWO things to fix:

### Fix 1: Defensive access in every component that reads `project.owner`

Search for every usage of `project.owner.initials`, `project.owner.name`, `project.owner.color`, etc. in the frontend. Change them all to use optional chaining:
- `project.owner.initials` → `project.owner?.initials ?? '??'`
- `project.owner.name` → `project.owner?.name ?? 'Unknown'`
- `project.owner.color` → `project.owner?.color ?? '#4f46e5'`

The crash happens at `lV` in the minified bundle which maps to a component rendering project initials. The most likely file is `frontend/src/pages/ProjectView.jsx` or a project card component. Also check `frontend/src/components/workspace/WorkspaceSections.jsx`.

### Fix 2: Make `normalizeProject` always return a valid `owner` object

In `AppContext.jsx` inside `normalizeProject()`, ensure the `owner` field is NEVER undefined even when `project_members` is empty or not yet loaded:

```js
// Current code (fragile):
const leaderMember = projectMembers.find(member => member.role === 'leader') || projectMembers[0]
const ownerUser = leaderMember?.users || fallbackUser || {}
const ownerName = ownerUser.name || ownerUser.email || 'Unnamed'

// Add explicit fallback at the end:
return {
  ...project,
  // ... other fields ...
  owner: project.owner ?? {
    name: ownerName || 'Unknown',
    initials: getInitials(ownerName || 'Unknown'),
    color: '#4f46e5',
  },
}
```

The `??` is correct but make sure `ownerName` is always a non-empty string before calling `getInitials`. If `ownerName` ends up as `''` or `undefined`, `getInitials('')` returns `'??'` which is fine — the current implementation handles that. The real problem is that `project.owner` being `undefined` means the `??` branch is taken but with a bad `ownerName`. Ensure the fallback chain is:
```js
const ownerName = ownerUser?.name || ownerUser?.email || 'Team'
```

### Fix 3: Guard the router-level component

In `frontend/src/pages/ProjectView.jsx` (or wherever projects are listed/shown), wrap any access to `project.owner` in a null check before rendering. A simple guard:
```jsx
{project?.owner?.initials ?? '??'}
```

This is especially important for the project list page that renders immediately on reload before data is available.

---

## BUG 3 (Vercel) & BUG 4/6 — "Failed to fetch" on member AI agents AND conflict agent broken

**Root cause (confirmed by code inspection):**

These are TWO separate but related issues:

### Issue A — Streaming response through Vercel times out (BUG 3 / member agents)

Vercel Serverless Functions have a **maximum response time of 10 seconds** on the Hobby plan and **60 seconds** on Pro. But more critically, **Vercel does NOT support streaming responses by default** on standard deployments. The member AI agents (`/api/agents/steps/{project_id}/{user_id}`) return a `StreamingResponse` from FastAPI. Vercel buffers the entire response before sending it to the client, and if the AI call takes more than the function timeout, it returns a 504 which `apiFetch` sees as a network error → "Failed to fetch".

**If your backend is deployed on Render/Railway/Fly.io (not Vercel):** This is a CORS or timeout issue. The `apiFetch` function in `api.js` has `AI_STREAM_TIMEOUT_MS = 45000` (45 seconds). If the Gemini call takes longer than that, the frontend AbortController fires and throws a "Backend did not respond" error. But the frontend `TaskBuddy.jsx` catches the `parseApiError` and shows "Failed to fetch" because the fetch itself never got a response — the stream was aborted before headers arrived.

### Issue B — Conflict agent shows no AI analysis (BUG 6)

In `backend/app/api/routes/conflicts.py`, when a conflict is raised (`POST /raise`), `analyze_conflict()` is called **synchronously** (with `await`) inside the request handler. If Gemini takes too long (or the `safe_generate_json` times out at 25 seconds), the whole `/raise` endpoint either:
1. Times out → returns 500 → frontend shows error and the conflict IS created in DB but has NO ai_output row
2. Returns the hardcoded fallback (the 3 generic suggestions) stored in the DB → the UI shows the fallback text and it LOOKS broken

When you then open the conflict detail, `GET /detail/{conflict_id}` queries `ai_outputs` for `type IN ('conflict_suggestion', 'summary')` and `content->>'conflict_id' = conflict_id`. If the fallback was stored, it shows generic useless text. If step 1 happened, nothing was stored → "No AI analysis available yet".

**What needs to change:**

### Fix for Conflict Agent (BUG 6):

**File: `backend/app/api/routes/conflicts.py`**

The `/raise` endpoint currently does `await analyze_conflict(...)` synchronously. This blocks the entire request. Instead, save the conflict first, return the response to the client immediately, then run the AI analysis as a background task.

Change the raise_conflict route to:

```python
@router.post("/raise")
async def raise_conflict(body: RaiseConflictRequest, current_user: dict = Depends(get_current_user)):
    # ... all the existing validation and DB insert logic stays the same ...
    # ... insert conflict, create log entry, build conflict_for_ai, get project_context ...
    
    # CHANGE: Don't await the AI call inline. Fire it as a background task.
    asyncio.create_task(_run_and_store_conflict_ai(
        conflict_id=conflict_id,
        conflict_for_ai=conflict_for_ai,
        project_context=project_context,
        project_id=body.project_id,
    ))
    
    # Return immediately without waiting for AI
    # ... rest of the return logic stays the same ...
```

Add a new helper function:
```python
async def _run_and_store_conflict_ai(conflict_id: str, conflict_for_ai: dict, project_context: dict, project_id: str):
    """Background task: run AI conflict analysis and store result."""
    try:
        thread_context = {"messages": [], "audit_log": []}
        ai_result = await analyze_conflict(conflict_for_ai, project_context, thread_context)
        ai_output_payload = {
            "conflict_id": conflict_id,
            "neutral_summary": ai_result.get("neutral_summary", ""),
            "suggestions": ai_result.get("suggestions", []),
            "generated_at": _utc_now_iso(),
        }
    except Exception as exc:
        logger.warning("Background conflict AI failed for %s: %s", conflict_id, exc)
        ai_output_payload = {
            "conflict_id": conflict_id,
            "neutral_summary": "A conflict was raised and is awaiting leader review.",
            "suggestions": [
                {"action": "Review the report with both parties", "rationale": "Confirms the details before changing work assignments.", "impact": "Creates a clear shared understanding of the issue."},
                {"action": "Adjust the task plan or workload", "rationale": "Reduces immediate pressure and can remove the source of tension.", "impact": "Updates responsibilities or timing for the affected work."},
                {"action": "Escalate for further review", "rationale": "Provides a path forward when the issue needs additional oversight.", "impact": "Moves the conflict into a formal follow-up process."},
            ],
            "generated_at": _utc_now_iso(),
            "error": str(exc),
        }
    
    try:
        db.table("ai_outputs").insert({
            "id": str(uuid.uuid4()),
            "project_id": project_id,
            "type": "summary",
            "content": ai_output_payload,
        }).execute()
    except Exception as db_exc:
        logger.warning("Failed to save conflict AI output for %s: %s", conflict_id, db_exc)
```

Then in the frontend `TeamConflictPage.jsx`, after raising a conflict successfully, show a message like "Conflict raised — AI analysis is being generated, check back in a moment" rather than expecting AI data to be immediately present.

### Fix for member agent streaming (BUG 3):

**If your backend is on Render/Railway (recommended):** The stream works fine — the issue is the 45-second frontend timeout combined with cold starts. In `frontend/src/services/api.js`, the `streamSteps` call uses `apiFetch` directly which has the AbortController. On Vercel cold starts or slow Gemini responses, this times out client-side.

Increase `AI_STREAM_TIMEOUT_MS` from 45000 to 90000:
```js
const AI_STREAM_TIMEOUT_MS = 90000  // was 45000
```

Also in `TaskBuddy.jsx`, the `generate()` function checks:
```js
if (final === fallbackText) {
  throw new Error('AI check-in service returned a fallback response...')
}
```
The `fallbackText` string is `'Check your top open task, pick one concrete next step, and commit progress today.'`. This check is correct but if the stream aborts mid-way, `accumulated` will be partial text that doesn't match this string — the error shown will be the AbortError message from `apiFetch`. So the "Failed to fetch" you see is literally a network-level timeout/abort, not a backend logic error.


## Summary of files to change per bug

| Bug | Files |
|-----|-------|
| 1 (notifications) | `backend/app/agents/summary.py`, `backend/app/agents/bottleneck.py`, `frontend/src/pages/leader/LeaderDashboard.jsx` |
| 2 (cooldown userId) | `frontend/src/lib/cooldown.js` + all callers |
| 5 (initials crash) | `frontend/src/contexts/AppContext.jsx`, `frontend/src/pages/ProjectView.jsx`, any component reading `project.owner` |
| 6 (conflict AI) | `backend/app/api/routes/conflicts.py` (make AI background task) |
| 3 (stream timeout) | `frontend/src/services/api.js` (increase timeout) OR full streaming→JSON migration if on Vercel |
