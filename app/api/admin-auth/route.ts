import { NextRequest } from 'next/server';
import { adminLogin, adminLogout, verifyAdminSession } from '@/lib/queries';
import {
  ADMIN_COOKIE,
  clearSessionCookie,
  createRateLimiter,
  getAdminTokenFromReq,
  getClientIp,
  handleApiError,
  jsonResponse,
  optionsResponse,
  setSessionCookie,
} from '@/lib/http';

const isRateLimited = createRateLimiter(8, 15 * 60 * 1000);

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { action, email, password, token: bodyToken } = body ?? {};

    if (action === 'logout') {
      const token = getAdminTokenFromReq(req, bodyToken);
      if (token) {
        await adminLogout(token);
      }
      const res = jsonResponse({ ok: true });
      clearSessionCookie(res, ADMIN_COOKIE, req);
      return res;
    }

    if (action === 'verify') {
      const silent = Boolean(body?.silent);
      const token = getAdminTokenFromReq(req, bodyToken);
      if (!token) {
        return silent
          ? jsonResponse({ ok: false, authenticated: false })
          : jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const session = await verifyAdminSession(token);
      if (!session) {
        const res = silent
          ? jsonResponse({ ok: false, authenticated: false })
          : jsonResponse({ error: 'Session expired' }, 401);
        clearSessionCookie(res, ADMIN_COOKIE, req);
        return res;
      }
      return jsonResponse({
        ok: true,
        authenticated: true,
        email: session.email,
        full_name: session.full_name,
        role: session.role,
        permissions: session.permissions,
      });
    }

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return jsonResponse({ error: 'Email and password are required' }, 400);
    }

    const ip = getClientIp(req);
    if (isRateLimited(`${email.trim().toLowerCase()}:${ip}`)) {
      return jsonResponse({ error: 'Too many login attempts. Please try again in 15 minutes.' }, 429);
    }

    const result = await adminLogin(email, password);
    if (!result) {
      return jsonResponse({ error: 'Invalid email or password' }, 401);
    }

    const res = jsonResponse({
      ok: true,
      token: result.token,
      expires_at: result.expires_at,
      email: result.email,
      full_name: result.full_name,
      role: result.role,
      permissions: result.permissions,
    });
    setSessionCookie(res, req, ADMIN_COOKIE, result.token, 12 * 60 * 60);
    return res;
  } catch (err) {
    return handleApiError('admin-auth', err);
  }
}
