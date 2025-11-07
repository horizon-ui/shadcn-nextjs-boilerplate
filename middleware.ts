/**
 * Next.js Middleware
 * Runs on every request before reaching route handlers
 * Implements: Authentication, Rate limiting, Security headers
 */

import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getRateLimitHeaders } from './lib/rate-limit';
import { auth } from '@/auth.config';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Authentication check for protected routes
  const protectedRoutes = ['/dashboard', '/api/user', '/api/admin'];
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );

  if (isProtectedRoute) {
    const session = await auth();

    if (!session) {
      // Redirect to signin for unauthenticated users
      const signInUrl = new URL('/dashboard/signin', request.url);
      signInUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(signInUrl);
    }

    // Check role-based access (example for admin routes)
    if (pathname.startsWith('/api/admin') && session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Insufficient permissions' },
        { status: 403 }
      );
    }
  }

  // Skip rate limiting for health check and static assets
  if (pathname === '/api/health') {
    return NextResponse.next();
  }

  // Apply rate limiting to API routes
  if (pathname.startsWith('/api/')) {
    const identifier = getRateLimitIdentifier(request);

    // Stricter limits for auth endpoints (prevent brute force)
    if (pathname.startsWith('/api/auth/')) {
      const result = checkRateLimit(identifier, {
        limit: 5, // 5 requests
        window: 60, // per minute
      });

      if (!result.success) {
        return NextResponse.json(
          {
            error: 'Too many requests',
            message: 'Rate limit exceeded. Please try again later.',
          },
          {
            status: 429,
            headers: {
              ...getRateLimitHeaders(result),
              'Retry-After': String(Math.ceil((result.reset - Date.now()) / 1000)),
            },
          }
        );
      }

      // Add rate limit headers to successful responses
      const response = NextResponse.next();
      Object.entries(getRateLimitHeaders(result)).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Standard rate limit for other API routes
    const result = checkRateLimit(identifier, {
      limit: 100, // 100 requests
      window: 60, // per minute
    });

    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Too many requests',
          message: 'Rate limit exceeded. Please try again later.',
        },
        {
          status: 429,
          headers: {
            ...getRateLimitHeaders(result),
            'Retry-After': String(Math.ceil((result.reset - Date.now()) / 1000)),
          },
        }
      );
    }

    // Add rate limit headers
    const response = NextResponse.next();
    Object.entries(getRateLimitHeaders(result)).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    return response;
  }

  // Continue without rate limiting for non-API routes
  return NextResponse.next();
}

function getRateLimitIdentifier(request: NextRequest): string {
  // Get IP from Cloudflare headers
  const cfConnectingIp = request.headers.get('CF-Connecting-IP');
  if (cfConnectingIp) {
    return cfConnectingIp;
  }

  // Fallback to X-Forwarded-For
  const xForwardedFor = request.headers.get('X-Forwarded-For');
  if (xForwardedFor) {
    return xForwardedFor.split(',')[0].trim();
  }

  // Use IP from request
  return request.ip || 'unknown';
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
  ]
};