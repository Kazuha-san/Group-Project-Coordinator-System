import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

let supabaseClient = null

if (!url || !key) {
  console.warn(
    'Supabase credentials missing! Authentication and database features will be unavailable. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
  )
  supabaseClient = {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      getSession: async () => ({ data: { session: null } }),
      getUser: async () => ({
        data: { user: null },
        error: new Error(
          'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are missing. Please add them to your environment.'
        ),
      }),
      signOut: async () => {},
      signInWithOAuth: async () => ({ error: new Error('Supabase environment variables missing') }),
    },
  }
} else {
  supabaseClient = createClient(url, key)
}

export const supabase = supabaseClient

