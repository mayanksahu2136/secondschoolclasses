import { NextRequest } from 'next/server';
import { adminChangePassword, adminGetEmail, verifyAdminSession, writeAuditLog } from '@/lib/queries';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = getAdminTokenFromReq(req, body?.token);
    const { action, currentPassword, newPassword } = body ?? {};
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);

    if (action === 'change-password') {
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return jsonResponse({ error: 'New password must be at least 8 characters' }, 400);
      }
      const session = await verifyAdminSession(token);
      if (!session) return jsonResponse({ error: 'Session expired' }, 401);
      await adminChangePassword(token, currentPassword || '', newPassword);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'admin_credentials',
        record_id: session.admin_id,
        details: { action: 'self-change-password' },
      }).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (action === 'get-email') {
      const admin = await adminGetEmail(token);
      return jsonResponse({ email: admin?.email || '', last_login_at: admin?.last_login_at || null });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    return handleApiError('admin-account', err);
  }
}
