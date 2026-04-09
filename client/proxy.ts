import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const hostname = request.headers.get('host') || '';

  // Get the current host without the port (e.g., admin.localhost from admin.localhost:3000)
  const currentHost = hostname.split(':')[0];
  
  // Check if the current host is the admin subdomain
  const isAdminSubdomain = currentHost === 'admin.localhost' || currentHost.startsWith('admin.');

  // Check if the requested path is for the admin dashboard
  const isAdminPath = url.pathname.startsWith('/admin');

  if (isAdminPath) {
    // SECURITY: If user tries to access /admin directly from the main domain (e.g. www.mysite.com/admin)
    // we redirect them to the home page.
    if (!isAdminSubdomain) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  } else {
    // USABILITY: If user goes exactly to the root of the admin subdomain (admin.localhost:3000/)
    // we redirect them automatically to the admin dashboard (/admin)
    if (isAdminSubdomain && url.pathname === '/') {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
  }

  // Allow the request to proceed normally
  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
