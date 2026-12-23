import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = 'dt_session';
const ADMIN_PREFIXES = ['/dashboard', '/doctors', '/patients', '/admin'];
const DOCTOR_PREFIXES = ['/doctor'];
const PATIENT_PREFIXES = ['/patient'];

type Role = 'patient' | 'doctor' | 'admin';

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function getRoleHome(role: Role): string {
  if (role === 'admin') return '/dashboard';
  if (role === 'doctor') return '/doctor';
  return '/patient';
}

function parseSessionToken(
  token?: string
): { valid: true; role: Role } | { valid: false } {
  if (!token) return { valid: false };
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return { valid: false };
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '='
    );
    const json = JSON.parse(atob(padded)) as { exp?: number; role?: string };
    if (typeof json.exp === 'number' && json.exp * 1000 <= Date.now()) {
      return { valid: false };
    }
    const role: Role =
      json.role === 'admin' || json.role === 'doctor' ? json.role : 'patient';
    return { valid: true, role };
  } catch {
    return { valid: false };
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
  const parsed = parseSessionToken(sessionToken);

  const isAdminRoute = matchesPrefix(pathname, ADMIN_PREFIXES);
  const isDoctorRoute = matchesPrefix(pathname, DOCTOR_PREFIXES);
  const isPatientRoute = matchesPrefix(pathname, PATIENT_PREFIXES);
  const isProtected = isAdminRoute || isDoctorRoute || isPatientRoute;

  if (isProtected && !parsed.valid) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    const response = NextResponse.redirect(loginUrl);
    if (sessionToken) {
      response.cookies.delete(SESSION_COOKIE);
    }
    return response;
  }

  if (parsed.valid) {
    const roleHome = getRoleHome(parsed.role);

    if (pathname === '/login' || pathname === '/register' || pathname === '/') {
      return NextResponse.redirect(new URL(roleHome, request.url));
    }

    if (isAdminRoute && parsed.role !== 'admin') {
      return NextResponse.redirect(new URL(roleHome, request.url));
    }
    if (isDoctorRoute && parsed.role !== 'doctor') {
      return NextResponse.redirect(new URL(roleHome, request.url));
    }
    if (isPatientRoute && parsed.role !== 'patient') {
      return NextResponse.redirect(new URL(roleHome, request.url));
    }
  } else if (pathname === '/') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/register',
    '/dashboard/:path*',
    '/doctors/:path*',
    '/patients/:path*',
    '/admin/:path*',
    '/doctor/:path*',
    '/patient/:path*',
  ],
};
