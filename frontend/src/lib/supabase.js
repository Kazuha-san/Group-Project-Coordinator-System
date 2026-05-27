// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

function normalizeSupabaseUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '')
  // Common misconfigurations in env vars include pasting /rest/v1 or /auth/v1.
  return trimmed.replace(/\/(rest|auth)\/v1$/i, '')
}

const normalizedUrl = normalizeSupabaseUrl(url)

if (!url || !key) {
  console.warn('Missing Supabase env vars. Auth will not work.')
} else if (normalizedUrl !== String(url).trim().replace(/\/+$/, '')) {
  console.warn('VITE_SUPABASE_URL appears to include an API path; using normalized project URL instead.')
}

function createMissingSupabaseClient() {
  const noopSubscription = {
    unsubscribe() {},
  }

  const missingError = () => new Error('Supabase env vars are not configured.')

  return {
    auth: {
      async getSession() {
        return { data: { session: null }, error: null }
      },
      onAuthStateChange() {
        return { data: { subscription: noopSubscription } }
      },
      async signInWithPassword() {
        return { data: null, error: missingError() }
      },
      async signInWithOAuth() {
        return { data: null, error: missingError() }
      },
      async signOut() {
        return { data: null, error: null }
      },
      async signUp() {
        return { data: null, error: missingError() }
      },
      async updateUser() {
        return { data: null, error: missingError() }
      },
    },
    channel() {
      return {
        on() {
          return this
        },
        subscribe() {
          return this
        },
      }
    },
    removeChannel() {},
    from() {
      const chain = {
        select() { return chain },
        eq() { return chain },
        in() { return chain },
        order() { return chain },
        single() { return chain },
        maybeSingle() { return chain },
        insert() { return chain },
        update() { return chain },
        delete() { return chain },
        limit() { return chain },
        then(resolve) {
          return resolve({ data: null, error: missingError() })
        },
        execute() {
          return Promise.resolve({ data: null, error: missingError() })
        },
      }
      return chain
    },
  }
}

export const supabase = normalizedUrl && key ? createClient(normalizedUrl, key) : createMissingSupabaseClient()
