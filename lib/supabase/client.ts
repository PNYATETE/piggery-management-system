import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  // Hardcoded temporarily to bypass env var issue
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zvinghiuqmlzcdvyflnr.supabase.co'
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2aW5naGl1cW1semNkdnlmbG5yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4MzcwMjgsImV4cCI6MjA4ODQxMzAyOH0.KBTbjyXa7HJdHIzryGXXk9w_iog2rpqsM-HBHQIfXPg'

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}
