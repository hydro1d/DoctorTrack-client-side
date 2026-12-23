import { NextResponse, type NextRequest } from 'next/server';

const API_BASE =
  (
    process.env.API_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:5000'
  ).replace(/\/+$/, '');

function getRoleHome(role?: string): string {
  if (role === 'admin') return '/dashboard';
  if (role === 'doctor') return '/doctor';
  return '/patient';
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')?.trim() || '';
  const requestedRedirect = req.nextUrl.searchParams.get('redirect')?.trim() || '';

  if (!token) {
    return NextResponse.redirect(new URL('/login?error=oauth_missing_token', req.url));
  }

  try {
    const upstream = await fetch(`${API_BASE}/api/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    const payload = (await upstream.json()) as {
      success?: boolean;
      data?: { user?: { role?: string } };
    };

    if (!upstream.ok || !payload.success || !payload.data?.user) {
      return NextResponse.redirect(new URL('/login?error=oauth_invalid_token', req.url));
    }

    const roleHome = getRoleHome(payload.data.user.role);
    const safeTarget =
      requestedRedirect &&
      requestedRedirect.startsWith('/') &&
      !requestedRedirect.startsWith('//')
        ? requestedRedirect
        : roleHome;

    const response = NextResponse.redirect(new URL(safeTarget, req.url));
    const isProd = process.env.NODE_ENV === 'production';

    response.cookies.set('dt_session', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.redirect(new URL('/login?error=oauth_server_unreachable', req.url));
  }
}
