import { NextRequest } from 'next/server';
import { requestMobileOtp } from '@/lib/queries-v3';
import { getClientIp, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const phone = String(body?.phone || '');
    const portal = body?.portal === 'parent' ? 'parent' : 'student';
    const ip = getClientIp(req);
    const result = await requestMobileOtp(phone, portal, ip);
    return jsonResponse(result);
  } catch (err) {
    return handleApiError('otp/request', err, 'Unable to send OTP right now');
  }
}
