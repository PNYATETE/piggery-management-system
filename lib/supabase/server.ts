import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/**
 * Especially important if using Fluid compute: Don't put this client in a
 * global variable. Always create a new client within each function when using
 * it.
 */
export async function createClient() {
  // Hardcoded temporarily to bypass env var issue
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zvinghiuqmlzcdvyflnr.supabase.co'
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2aW5naGl1cW1semNkdnlmbG5yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4MzcwMjgsImV4cCI6MjA4ODQxMzAyOH0.KBTbjyXa7HJdHIzryGXXk9w_iog2rpqsM-HBHQIfXPg'

  const cookieStore = await cookies()

  return createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // The "setAll" method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    },
  )
}
