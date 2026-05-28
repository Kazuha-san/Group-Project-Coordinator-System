# Codex Deployment Checklist Prompt

Copy and paste this entire prompt into Codex:

---

I am deploying a React (Vite) frontend on Vercel and a FastAPI backend on Render.
My frontend URL is: https://group-project-coordinator-system-sagar-s-projects9.vercel.app
My backend is hosted on Render (https://nexusconnect-i36k.onrender.com)

Please go through my entire codebase and check every item in this list.
For each item, tell me if it PASS, FAIL, or NEEDS CHANGE, and if it needs a change, show me exactly what to change.

---

## BACKEND CHECKS (FastAPI / Render)

- [ ] 1. CORS middleware is present and includes the Vercel production URL, localhost:5173, and localhost:3000 in allow_origins
- [ ] 2. CORS allows credentials, all methods, and all headers
- [ ] 3. All environment variables (Supabase URL, Supabase key, Gemini API key, GitHub token, Gmail credentials) are read from os.environ and NOT hardcoded
- [ ] 4. A requirements.txt exists with all dependencies listed
- [ ] 5. The FastAPI app object is named "app"
- [ ] 6. There is a root route GET "/" that returns a health check response so Render knows the server is alive
- [ ] 7. APScheduler jobs are wrapped in try/except so if they fail they don't crash the whole server
- [ ] 8. No references to localhost in any API URLs inside the backend code
- [ ] 9. Uvicorn is configured to bind to 0.0.0.0 and read PORT from environment variable like this: uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8000)))

---

## FRONTEND CHECKS (React / Vercel)

- [ ] 10. All API calls use an environment variable for the base URL (VITE_API_URL) and NOT hardcoded localhost:8000
- [ ] 11. A .env.example file exists showing what environment variables are needed
- [ ] 12. .env is in .gitignore so API keys are never pushed to GitHub
- [ ] 13. The Supabase client is initialized using environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY)
- [ ] 14. Google OAuth sign in is using supabase.auth.signInWithOAuth({ provider: 'google' }) and NOT email/password
- [ ] 15. After OAuth login, the app redirects to the correct production URL and not localhost
- [ ] 16. There is no hardcoded localhost URL anywhere in the frontend code
- [ ] 17. All fetch/axios calls have error handling with try/catch so a failed API call shows an error message instead of infinite loading screen
- [ ] 18. The loading screen has a timeout — if backend doesn't respond in 10 seconds show an error instead of spinning forever

---

## ENVIRONMENT VARIABLES CHECKLIST

Tell me which of these are missing from the codebase and need to be added to Vercel dashboard and Render dashboard:

**Vercel (Frontend) needs:**
- VITE_API_URL
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY

**Render (Backend) needs:**
- SUPABASE_URL
- SUPABASE_KEY
- GEMINI_API_KEY
- GITHUB_TOKEN
- GMAIL_CLIENT_ID
- GMAIL_CLIENT_SECRET
- PORT

---

## AFTER THE CHECK

For every item that is FAIL or NEEDS CHANGE:
1. Show me the exact file and line number
2. Show me the current broken code
3. Show me the fixed code
4. Do not change anything else in the file

Do the fixes one file at a time and confirm each one before moving to the next.
