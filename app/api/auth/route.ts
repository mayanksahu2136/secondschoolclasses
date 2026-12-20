import { NextRequest } from 'next/server';
import {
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
      classLabel,
      address,
      currentPassword,
      newPassword,
    } = body ?? {};
    const token = getStudentTokenFromReq(req, body?.token);

    if (action === 'register') {
      return jsonResponse(
        {
          error:
            'Public self-registration is disabled. Student accounts are approved by Second School Classes administration — please submit an Admission Application at /register.',
        },
        403
      );
    }

    if (action === 'login') {
      if (process.env.ALLOW_LEGACY_STUDENT_PASSWORD_LOGIN !== 'true') {
        return jsonResponse(
          {
            error:
              'Student login now uses registered mobile number OTP verification. Please use the OTP login form.',
          },
          403
        );
      }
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
        class_label: classLabel,
        address,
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
