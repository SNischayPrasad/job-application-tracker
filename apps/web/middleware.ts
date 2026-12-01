import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC = ['/login', '/register'];

/** Lightweight route guard: redirect to /login when no session cookie is present. The API still verifies the JWT. */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasToken = Boolean(req.cookies.get('jt_token')?.value);
  if (pathname === '/') return NextResponse.redirect(new URL(hasToken ? '/dashboard' : '/login', req.url));
  if (!hasToken && !PUBLIC.includes(pathname)) return NextResponse.redirect(new URL('/login', req.url));
  if (hasToken && PUBLIC.includes(pathname)) return NextResponse.redirect(new URL('/dashboard', req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next|favicon|icon|manifest|sw.js).*)'],
};
