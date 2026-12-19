import { NextRequest } from 'next/server';
import {
  adminSelect,
  adminInsert,
  adminUpdate,
  adminDelete,
  adminUpsertSettings,
  getDashboardStats,
  getDashboardActivity,
  verifyAdminSession,
  writeAuditLog,
} from '@/lib/queries';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';
import { hasPermission, TABLE_PERMISSION_MAP } from '@/lib/rbac';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const token = getAdminTokenFromReq(req);
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);

    const session = await verifyAdminSession(token);
    if (!session) return jsonResponse({ error: 'Session expired. Please sign in again.' }, 401);

    const body = await req.json().catch(() => ({}));
    const { operation, table, id, data: record, filters } = body ?? {};

    if (operation === 'stats') {
      if (session.role !== 'superadmin' && !hasPermission(session, 'cms') && !hasPermission(session, 'students')) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const [stats, activity] = await Promise.all([
        getDashboardStats(),
        getDashboardActivity(),
      ]);
      return jsonResponse({ stats, activity });
    }

    if (operation === 'upsert-settings') {
      if (session.role !== 'superadmin') {
        return jsonResponse({ error: 'Only Superadmin can modify website settings' }, 403);
      }
      const rows = await adminUpsertSettings(record);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'website_settings',
        record_id: null,
        details: { operation: 'upsert-settings', keys: Object.keys(record || {}) },
      }).catch(() => {});
      return jsonResponse({ rows });
    }

    if (table === 'audit_logs') {
      if (session.role !== 'superadmin') {
        return jsonResponse({ error: 'Only Superadmin can view audit logs' }, 403);
      }
    } else if (table === 'website_settings') {
      if (operation !== 'select' && session.role !== 'superadmin') {
        return jsonResponse({ error: 'Only Superadmin can modify website settings' }, 403);
      }
    } else {
      const requiredPerm = TABLE_PERMISSION_MAP[table];
      if (!requiredPerm) {
        if (session.role !== 'superadmin') {
          return jsonResponse({ error: 'Forbidden table access' }, 403);
        }
      } else if (!hasPermission(session, requiredPerm)) {
        return jsonResponse({ error: `Permission denied for ${table}` }, 403);
      }
    }

    if (operation === 'select') {
      const rows = await adminSelect(table, filters, record);
      return jsonResponse({ rows });
    }

    let result: any[] = [];
    let action = '';

    if (operation === 'insert') {
      action = 'insert';
      result = await adminInsert(table, record);
    } else if (operation === 'update') {
      action = 'update';
      if (!id) return jsonResponse({ error: 'Missing record id' }, 400);
      result = await adminUpdate(table, id, record);
    } else if (operation === 'delete') {
      action = 'delete';
      if (!id) return jsonResponse({ error: 'Missing record id' }, 400);
      result = await adminDelete(table, id);
    } else {
      return jsonResponse({ error: 'Unknown operation' }, 400);
    }

    const recordId = id || result?.[0]?.id || result?.[0]?.key || null;
    await writeAuditLog({
      admin_id: session.admin_id,
      admin_email: session.email,
      action,
      table_name: table,
      record_id: recordId,
      details: { operation, table },
    }).catch(() => {});

    return jsonResponse({ rows: result || [] });
  } catch (err) {
    return handleApiError('admin-crud', err, 'Operation failed');
  }
}
