import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@/lib/queries';

export const ADMIN_COOKIE = 'ssc_admin_session';
export const STUDENT_COOKIE = 'ssc_student_session';
export const PARENT_COOKIE = 'ssc_parent_session';

export const corsHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store, max-age=0',
};

export function jsonResponse(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: corsHeaders });
}

export function optionsResponse() {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export function getBearerToken(req: NextRequest): string {
  const header = req.headers.get('Authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}

export function getAdminTokenFromReq(req: NextRequest, bodyToken?: unknown): string {
  const bearer = getBearerToken(req);
  if (bearer) return bearer;
  if (typeof bodyToken === 'string' && bodyToken.trim()) return bodyToken.trim();
  return req.cookies.get(ADMIN_COOKIE)?.value || '';
}

export function getStudentTokenFromReq(req: NextRequest, bodyToken?: unknown): string {
  const bearer = getBearerToken(req);
  if (bearer) return bearer;
  if (typeof bodyToken === 'string' && bodyToken.trim()) return bodyToken.trim();
  return req.cookies.get(STUDENT_COOKIE)?.value || '';
}

export function getParentTokenFromReq(req: NextRequest, bodyToken?: unknown): string {
  const bearer = getBearerToken(req);
  if (bearer) return bearer;
  if (typeof bodyToken === 'string' && bodyToken.trim()) return bodyToken.trim();
  return req.cookies.get(PARENT_COOKIE)?.value || '';
}

function isHttpsRequest(req?: NextRequest): boolean {
  if (!req) return process.env.NODE_ENV === 'production';
  const forwardedProto = req.headers.get('x-forwarded-proto');
  return forwardedProto === 'https' || req.nextUrl.protocol === 'https:';
}

export function setSessionCookie(
  res: NextResponse,
  req: NextRequest,
  name: string,
  token: string,
  maxAgeSeconds = 12 * 60 * 60
) {
  res.cookies.set({
    name,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
    secure: isHttpsRequest(req),
  });
}

export function clearSessionCookie(res: NextResponse, name: string, req?: NextRequest) {
  res.cookies.set({
    name,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: isHttpsRequest(req),
  });
}

export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'local';
}

export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>();
  return function isRateLimited(key: string): boolean {
    const now = Date.now();
    if (hits.size > 1000) {
      hits.forEach((v, k) => {
        if (now > v.reset) hits.delete(k);
      });
    }
    const entry = hits.get(key);
    if (!entry || now > entry.reset) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return false;
    }
    entry.count += 1;
    return entry.count > limit;
  };
}

export function handleApiError(context: string, err: unknown, fallbackMessage = 'Something went wrong') {
  if (err instanceof ApiError) {
    return jsonResponse({ error: err.message }, err.status);
  }
  const pgCode = (err as { code?: string })?.code;
  if (pgCode === '23505') {
    return jsonResponse({ error: 'A record with this unique value already exists.' }, 409);
  }
  if (pgCode === '23503' || pgCode === '23514' || pgCode === '22P02' || pgCode === '23502') {
    return jsonResponse({ error: 'Invalid or missing field value.' }, 400);
  }
  console.error(`${context} error:`, err);
  return jsonResponse({ error: fallbackMessage }, 500);
}
