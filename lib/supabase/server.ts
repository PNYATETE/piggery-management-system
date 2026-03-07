import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Check environment variables once
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function createClient() {
  // Return null if env vars are not configured - no errors thrown
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.log('[v0] Supabase env vars not set, returning null')
    return null
  }

  const cookieStore = await cookies()

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Ignore - called from Server Component
        }
      },
    },
  })
}
