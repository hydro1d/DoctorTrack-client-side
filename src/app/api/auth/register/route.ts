import { NextResponse, type NextRequest } from 'next/server';

const API_BASE =
  (
    process.env.API_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:5000'
  ).replace(/\/+$/, '');

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const upstream = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await upstream.json();

    if (!upstream.ok || !data?.success || !data?.data?.token) {
      return NextResponse.json(data, { status: upstream.status || 400 });
    }

    const response = NextResponse.json(data, { status: 201 });
    const isProd = process.env.NODE_ENV === 'production';

    response.cookies.set('dt_session', data.data.token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: 'Unable to reach DoctTrackAppoint API server.',
        data: null,
        meta: null,
        errors: null,
      },
      { status: 502 }
    );
  }
}
