import { NextRequest } from 'next/server';
import {
  studentRegister,
  studentLogin,
  studentLogout,
  verifyStudentSession,
  studentChangePassword,
  updateStudentProfile,
  requestStudentPasswordReset,
} from '@/lib/queries';
import {
  STUDENT_COOKIE,
  clearSessionCookie,
  createRateLimiter,
  getClientIp,
  getStudentTokenFromReq,
  handleApiError,
  jsonResponse,
  optionsResponse,
  setSessionCookie,
} from '@/lib/http';

const isLoginRateLimited = createRateLimiter(10, 15 * 60 * 1000);

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const checkOnly = req.nextUrl.searchParams.get('check') === '1';
    const token = getStudentTokenFromReq(req);
    if (!token) {
      return checkOnly
        ? jsonResponse({ authenticated: false, student: null })
        : jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const student = await verifyStudentSession(token);
    if (!student) {
      const res = checkOnly
        ? jsonResponse({ authenticated: false, student: null })
        : jsonResponse({ error: 'Session expired' }, 401);
      clearSessionCookie(res, STUDENT_COOKIE, req);
      return res;
    }

    return jsonResponse({ authenticated: true, student });
  } catch (err) {
    return handleApiError('auth/me', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      action,
      email,
      password,
      fullName,
      phone,
      classLabel,
      currentPassword,
      newPassword,
    } = body ?? {};
    const token = getStudentTokenFromReq(req, body?.token);

    if (action === 'register') {
      if (!email || !password || !fullName || String(fullName).trim().length < 2) {
        return jsonResponse({ error: 'Full name, email and password are required' }, 400);
      }
      if (String(password).length < 6) {
        return jsonResponse({ error: 'Password must be at least 6 characters' }, 400);
      }
      await studentRegister(email, password, fullName, phone || '', classLabel || '');
      return jsonResponse({ ok: true });
    }

    if (action === 'login') {
      if (!email || !password) return jsonResponse({ error: 'Email and password are required' }, 400);
      const ip = getClientIp(req);
      if (isLoginRateLimited(`${String(email).trim().toLowerCase()}:${ip}`)) {
        return jsonResponse({ error: 'Too many login attempts. Please try again later.' }, 429);
      }
      const result = await studentLogin(email, password);
      if (!result) return jsonResponse({ error: 'Invalid email or password' }, 401);
      const res = jsonResponse({
        ok: true,
        token: result.token,
        email: result.email,
        full_name: result.full_name,
        phone: result.phone,
        class_label: result.class_label,
      });
      setSessionCookie(res, req, STUDENT_COOKIE, result.token, 12 * 60 * 60);
      return res;
    }

    if (action === 'logout') {
      if (token) await studentLogout(token);
      const res = jsonResponse({ ok: true });
      clearSessionCookie(res, STUDENT_COOKIE, req);
      return res;
    }

    if (action === 'update-profile') {
      if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);
      const student = await updateStudentProfile(token, {
        full_name: fullName,
        phone,
        class_label: classLabel,
      });
      return jsonResponse({ ok: true, student });
    }

    if (action === 'change-password') {
      if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        return jsonResponse({ error: 'New password must be at least 6 characters' }, 400);
      }
      await studentChangePassword(token, currentPassword || '', newPassword);
      return jsonResponse({ ok: true });
    }

    if (action === 'reset-password') {
      if (!email || typeof email !== 'string') {
        return jsonResponse({ error: 'Enter a valid email address' }, 400);
      }
      await requestStudentPasswordReset(email);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    return handleApiError('auth', err);
  }
}
