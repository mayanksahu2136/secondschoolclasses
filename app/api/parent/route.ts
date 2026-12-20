import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { getParentDashboardData, parentLogout, verifyParentSession } from '@/lib/queries-v3';
import {
  PARENT_COOKIE,
  clearSessionCookie,
  getParentTokenFromReq,
  handleApiError,
  jsonResponse,
  optionsResponse,
} from '@/lib/http';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const token = getParentTokenFromReq(req);
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);
    const parent = await verifyParentSession(token);
    if (!parent) {
      const res = jsonResponse({ error: 'Session expired' }, 401);
      clearSessionCookie(res, PARENT_COOKIE, req);
      return res;
    }
    const studentId = req.nextUrl.searchParams.get('studentId') || undefined;
    const data = await getParentDashboardData(parent.id, studentId);
    return jsonResponse({ parent, ...data });
  } catch (err) {
    return handleApiError('parent GET', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = getParentTokenFromReq(req, body?.token);

    if (body?.action === 'logout') {
      if (token) await parentLogout(token);
      const res = jsonResponse({ ok: true });
      clearSessionCookie(res, PARENT_COOKIE, req);
      return res;
    }

    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);
    const parent = await verifyParentSession(token);
    if (!parent) return jsonResponse({ error: 'Session expired' }, 401);

    if (body?.action === 'mark-notification-read') {
      if (!UUID_RE.test(String(body?.id || ''))) {
        return jsonResponse({ error: 'Invalid notification ID' }, 400);
      }
      await query(
        `UPDATE notifications SET is_read = true
         WHERE id = $1 AND recipient_type = 'parent' AND recipient_id = $2`,
        [body.id, parent.id]
      );
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    return handleApiError('parent POST', err);
  }
}
