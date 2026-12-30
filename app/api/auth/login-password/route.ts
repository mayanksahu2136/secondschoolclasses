import { NextRequest } from 'next/server';
import { loginWithMobilePassword } from '@/lib/queries-v3';
import {
  PARENT_COOKIE,
  STUDENT_COOKIE,
  createRateLimiter,
  getClientIp,
  handleApiError,
  jsonResponse,
  optionsResponse,
  setSessionCookie,
} from '@/lib/http';

export const dynamic = 'force-dynamic';
const isRateLimited = createRateLimiter(10, 15 * 60 * 1000);

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const phone = String(body?.phone || '');
    const password = String(body?.password || '');
    const portal = body?.portal === 'parent' ? 'parent' : 'student';

    const ip = getClientIp(req);
    const key = `${portal}:${phone.replace(/\D/g, '').slice(-10)}:${ip}`;
    if (isRateLimited(key)) {
      return jsonResponse({ error: 'Too many login attempts. Try again later.' }, 429);
    }

    const result = await loginWithMobilePassword(phone, password, portal);
    const res = jsonResponse({
      ok: true,
      portal: result.portal,
      expires_at: result.expires_at,
      user: result.user,
    });
    const cookieName = result.portal === 'parent' ? PARENT_COOKIE : STUDENT_COOKIE;
    setSessionCookie(res, req, cookieName, result.token, 12 * 60 * 60);
    return res;
  } catch (err) {
    return handleApiError('auth/login-password', err, 'Unable to sign in');
  }
}
