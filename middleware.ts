import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // Rutas públicas (accesibles sin auth)
  const publicRoutes = ['/auth/login', '/auth/register', '/auth/forgot-password', '/client']
  const isPublicRoute = publicRoutes.some(r => pathname.startsWith(r))

  // Si no está autenticado y no es ruta pública → redirigir a login
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  // Si está autenticado, obtener su rol
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const role = profile?.role

    // Si está en login/register y ya tiene sesión → redirigir según rol
    if (pathname.startsWith('/auth/')) {
      const url = request.nextUrl.clone()
      if (role === 'super_admin') url.pathname = '/super-admin/dashboard'
      else if (role === 'admin') url.pathname = '/admin/dashboard'
      else if (role === 'worker') url.pathname = '/worker/dashboard'
      else url.pathname = '/client/profile'
      return NextResponse.redirect(url)
    }

    // Proteger rutas por rol
    if (pathname.startsWith('/super-admin') && role !== 'super_admin') {
      return NextResponse.redirect(new URL('/auth/login', request.url))
    }
    if (pathname.startsWith('/admin') && role !== 'admin' && role !== 'super_admin') {
      return NextResponse.redirect(new URL('/auth/login', request.url))
    }
    if (pathname.startsWith('/worker') && role !== 'worker' && role !== 'admin' && role !== 'super_admin') {
      return NextResponse.redirect(new URL('/auth/login', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons|screenshots|manifest.json|sw.js|workbox-*.js).*)',
  ],
}
