import { NextResponse, type NextRequest } from 'next/server';

const API_BASE =
  (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(
    /\/+$/,
    ''
  );

export async function GET(req: NextRequest) {
  const token = req.cookies.get('dt_session')?.value;

  if (!token) {
    return NextResponse.json(
      {
        success: false,
        message: 'Not authenticated',
        data: null,
        meta: null,
        errors: null,
      },
      { status: 401 }
    );
  }

  try {
    const upstream = await fetch(`${API_BASE}/api/auth/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    const data = await upstream.json();

    if (!upstream.ok || !data?.success || !data?.data?.user) {
      const res = NextResponse.json(
        {
          success: false,
          message: 'Session expired',
          data: null,
          meta: null,
          errors: null,
        },
        { status: 401 }
      );
      res.cookies.delete('dt_session');
      return res;
    }

    return NextResponse.json({
      success: true,
      message: 'Session active',
      data: {
        user: data.data.user,
        token,
      },
      meta: null,
      errors: null,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: 'Unable to verify session with API server.',
        data: null,
        meta: null,
        errors: null,
      },
      { status: 502 }
    );
  }
}
