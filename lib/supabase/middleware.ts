import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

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

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (
    (request.nextUrl.pathname.startsWith('/protected') ||
     request.nextUrl.pathname.startsWith('/dashboard')) &&
    !user
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
