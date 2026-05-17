// lib/supabase.js — Shared Supabase client for frontend
// Uses the ANON key (safe to expose on frontend — Supabase RLS handles permissions)
// Import this wherever you need Supabase: auth, queries, realtime

import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
