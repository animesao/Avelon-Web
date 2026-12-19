import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { isManagerRole, isStaffRole } from './lib/roles'

const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
  console.error('CRITICAL: JWT_SECRET environment variable is not set!')
}

function isAdmin(request: NextRequest): boolean {
  if (!JWT_SECRET) return false
  
  const token = request.cookies.get('auth-token')?.value
  if (!token) return false
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role?: string }
    return isStaffRole(decoded.role)
  } catch {
    return false
  }
}

const STATIC_FILE_EXTENSIONS = /\.(ico|png|jpg|jpeg|svg|css|js|webp|woff2?|map|txt|xml|json)$/i

function addSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  const isDev = process.env.NODE_ENV !== 'production'
  const scriptSrc = isDev
    ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:;"
    : "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:;"
  
  response.headers.set('Content-Security-Policy', scriptSrc)
  
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  )
  
  return response
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ayeronode.pw'

  // Никогда не пропускать админские маршруты как статические файлы
  const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/api/admin')

  if (!isAdminRoute) {
    if (
      pathname.startsWith('/_next') ||
      pathname === '/maintenance' ||
      pathname.startsWith('/maintenance') ||
      STATIC_FILE_EXTENSIONS.test(pathname)
    ) {
      return addSecurityHeaders(NextResponse.next())
    }
  }

  if (pathname.startsWith('/api')) {
    const method = request.method
    
    if (pathname.startsWith('/api/admin')) {
      if (!JWT_SECRET) {
        console.error('[Middleware] JWT_SECRET not configured, blocking admin API access')
        return NextResponse.json(
          { error: 'Server configuration error' },
          { status: 500 }
        )
      }
      
      const token = request.cookies.get('auth-token')?.value
      
      if (!token) {
        return NextResponse.json(
          { error: 'Unauthorized: Authentication required' },
          { status: 401 }
        )
      }
      
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role?: string }
        
        // Тикеты доступны всем сотрудникам, остальные админ-API — кураторам и админам
        const allowed = pathname.startsWith('/api/admin/support')
          ? isStaffRole(decoded.role)
          : isManagerRole(decoded.role)

        if (!allowed) {
          console.warn(`[Middleware] Non-staff user attempted to access admin API: ${pathname}`)
          return NextResponse.json(
            { error: 'Forbidden: Admin access required' },
            { status: 403 }
          )
        }
      } catch (error) {
        console.warn(`[Middleware] Invalid token for admin API access: ${pathname}`)
        return NextResponse.json(
          { error: 'Unauthorized: Invalid or expired token' },
          { status: 401 }
        )
      }
    }
    
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      let origin = request.headers.get('origin')
      const referer = request.headers.get('referer')
      const forwardedHost = request.headers.get('x-forwarded-host')
      const forwardedProto = request.headers.get('x-forwarded-proto') || 'https'
      
      if (!origin && forwardedHost) {
        origin = `${forwardedProto}://${forwardedHost}`
      }
      
      const webhookPaths = [
        '/api/heleket/',
        '/api/yoomoney/',
        '/api/crystalpay/',
        '/api/freekassa/',
        '/api/platega/',
        '/api/cron/',
        '/api/support/incoming'
      ]
      const isWebhook = webhookPaths.some(path => pathname.startsWith(path))
      
      if (isWebhook) {
        return addSecurityHeaders(NextResponse.next())
      }
      
      const allowedOrigins = [
        baseUrl,
        'https://dash.ayeronode.pw',
        'https://ayeronode.pw',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
      ]

      const normalizeOrigin = (urlStr: string): string => {
        try {
          return new URL(urlStr).origin.toLowerCase()
        } catch {
          return urlStr.toLowerCase()
        }
      }

      const allowedOriginsSet = new Set(allowedOrigins.map(normalizeOrigin))
      
      if (origin) {
        const reqOrigin = normalizeOrigin(origin)
        if (!allowedOriginsSet.has(reqOrigin)) {
          console.warn(`[Middleware] Blocked request from origin: ${origin} for path: ${pathname}`)
          return new NextResponse('Forbidden: Invalid Origin', { status: 403 })
        }
      } else if (referer) {
        const refOrigin = normalizeOrigin(referer)
        if (!allowedOriginsSet.has(refOrigin)) {
          console.warn(`[Middleware] Blocked request with untrusted referer: ${referer} for path: ${pathname}`)
          return new NextResponse('Forbidden: Invalid Referer', { status: 403 })
        }
      } else {
        const allowedWithoutOrigin = [
          '/api/auth/login',
          '/api/auth/register',
          '/api/auth/forgot-password',
          '/api/auth/reset-password',
          '/api/auth/verify-account',
          '/api/auth/verify-email',
          '/api/auth/resend-verification',
        ]
        if (!allowedWithoutOrigin.includes(pathname)) {
          console.warn(`[Middleware] Blocked state-changing request without origin/referer to: ${pathname}`)
          return new NextResponse('Forbidden: Missing Origin/Referer', { status: 403 })
        }
      }
    }
    
    return addSecurityHeaders(NextResponse.next())
  }

  const maintenanceMode = request.cookies.get('maintenance-mode')?.value === 'true'
  
  if (maintenanceMode && !pathname.startsWith('/admin')) {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.redirect(new URL('/maintenance', baseUrl))
    }
  }

  // Защита админки
  if (pathname.startsWith('/admin')) {
    if (!JWT_SECRET) {
      console.error('[Middleware] JWT_SECRET not configured, blocking admin access')
      return NextResponse.redirect(new URL('/client', baseUrl))
    }
    
    const token = request.cookies.get('auth-token')?.value

    if (!token) {
      return NextResponse.redirect(new URL('/client', baseUrl))
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role?: string }
      
      if (!isStaffRole(decoded.role)) {
        return NextResponse.redirect(new URL('/client', baseUrl))
      }
    } catch {
      return NextResponse.redirect(new URL('/client', baseUrl))
    }
  }

  return addSecurityHeaders(NextResponse.next())
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
  runtime: 'nodejs',
}
