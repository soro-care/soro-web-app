import { NextResponse, type NextRequest } from 'next/server';
const protectedRoutes = [
  '/home',
  '/corner',
  '/tools',
  '/sessions',
  '/session-room',
  '/help',
  '/safespace',
  '/echoes',
  '/psn',
  '/profile',
  '/survey',
  '/dashboard',
  '/users',
  '/all-bookings',
  '/moderation',
  '/analytics',
  '/settings',
  '/content',
  '/support-tickets',
  '/peer-applications',
  '/operations',
  '/community-operations',
  '/mood-reports',
  '/professional/overview',
  '/professional/availability',
  '/professional/sessions',
  '/professional/resources',
  '/professional/account',
];
// This cookie is only a routing hint. The API must validate tokens and roles.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    protectedRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`)) &&
    !request.cookies.get('soro_auth')?.value
  ) {
    const login = pathname.startsWith('/professional/') ? '/professional/login' : '/login';
    const url = new URL(login, request.url);
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)'],
};
