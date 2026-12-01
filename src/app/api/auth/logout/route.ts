import { NextResponse } from 'next/server';

const API_BASE =
  (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(
    /\/+$/,
    ''
  );

export async function POST() {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: 'POST',
      cache: 'no-store',
    });
  } catch {
    // Ignore upstream logout failure when clearing local session
  }

  const response = NextResponse.json({
    success: true,
    message: 'Logged out successfully',
    data: null,
    meta: null,
    errors: null,
  });

  response.cookies.set('dt_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
