import { NextRequest } from 'next/server';
import { verifyMobileOtp } from '@/lib/queries-v3';
import {
  PARENT_COOKIE,
  STUDENT_COOKIE,
  handleApiError,
  jsonResponse,
  optionsResponse,
  setSessionCookie,
} from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const phone = String(body?.phone || '');
    const otp = String(body?.otp || '');
    const portal = body?.portal === 'parent' ? 'parent' : 'student';

    const result = await verifyMobileOtp(phone, otp, portal);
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
    return handleApiError('otp/verify', err, 'OTP verification failed');
  }
}
