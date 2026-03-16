import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// DISABLED MIDDLEWARE FOR DEVELOPMENT TESTING
// All authentication redirects have been turned off

export function middleware(request: NextRequest) {
  // Middleware disabled - no authentication checks
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register', '/'],
};
