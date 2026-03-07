import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Updated: Force cache invalidation - March 2026
// Demo mode configuration
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'
const DEMO_USER_ID = 'demo-user-12345'

export async function updateSession(request: NextRequest) {
  // Check for demo session cookie from frontend "Try Demo" button
  const demoSession = request.cookies.get('x-demo-session')?.value === 'true'

  // If demo mode is enabled via env or session cookie, bypass authentication for protected routes
  if (DEMO_MODE || demoSession) {
    // Set demo user in cookies for client-side access
    const response = NextResponse.next({ request })
    response.cookies.set('x-demo-user', DEMO_USER_ID, { httpOnly: false })
    response.cookies.set('x-demo-mode', 'true', { httpOnly: false })
    return response
  }

  // Get environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // If environment variables are not set, allow the request to continue
  // This prevents crashes during initial setup
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('[v0] Supabase env vars missing - URL:', !!supabaseUrl, 'Key:', !!supabaseAnonKey)
    return NextResponse.next({ request })
  }
  
  console.log('[v0] Supabase middleware running with env vars configured')

  let supabaseResponse = NextResponse.next({
    request,
  })

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // Do not run code between createServerClient and
  // supabase.auth.getUser(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (
    (request.nextUrl.pathname.startsWith('/protected') ||
     request.nextUrl.pathname.startsWith('/dashboard')) &&
    !user
  ) {
    // no user, redirect to the login page
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
