import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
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
import { getTeacherBatchIds } from '@/lib/queries-v3';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';
import { hasPermission, TABLE_PERMISSION_MAP } from '@/lib/rbac';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BATCH_SCOPED_TABLES = new Set(['timetable_entries', 'assignments', 'doubts']);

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

    // Enforce teacher batch isolation on sensitive batch-scoped tables
    const isTeacherScoped = session.role !== 'superadmin';
    const teacherBatches =
      isTeacherScoped && (table === 'batches' || BATCH_SCOPED_TABLES.has(table))
        ? await getTeacherBatchIds(session.admin_id)
        : null;

    if (isTeacherScoped && table === 'batches' && operation !== 'select') {
      return jsonResponse({ error: 'Only Superadmin can create, edit, or delete batches' }, 403);
    }

    if (operation === 'select') {
      const rows = await adminSelect(table, filters, record);
      if (teacherBatches !== null) {
        const allowedSet = new Set(teacherBatches);
        const filteredRows =
          table === 'batches'
            ? rows.filter((r: any) => allowedSet.has(r.id))
            : rows.filter((r: any) =>
                table === 'timetable_entries'
                  ? allowedSet.has(r.batch_id)
                  : !r.batch_id || allowedSet.has(r.batch_id)
              );
        return jsonResponse({ rows: filteredRows });
      }
      return jsonResponse({ rows });
    }

    if (teacherBatches !== null && BATCH_SCOPED_TABLES.has(table)) {
      const allowedSet = new Set(teacherBatches);
      if (operation === 'insert') {
        const targetBatchId = record?.batch_id ? String(record.batch_id) : '';
        if (!targetBatchId || !UUID_RE.test(targetBatchId) || !allowedSet.has(targetBatchId)) {
          return jsonResponse({ error: 'Forbidden: select one of your assigned batches' }, 403);
        }
      } else if ((operation === 'update' || operation === 'delete') && id && UUID_RE.test(String(id))) {
        const existingRes = await query(`SELECT batch_id FROM ${table} WHERE id = $1`, [id]);
        const existing = existingRes.rows[0];
        if (!existing) return jsonResponse({ error: 'Record not found' }, 404);
        const existingBatch = existing.batch_id ? String(existing.batch_id) : '';
        if (table === 'timetable_entries' && !allowedSet.has(existingBatch)) {
          return jsonResponse({ error: 'Forbidden for this batch' }, 403);
        }
        if (table !== 'timetable_entries' && existingBatch && !allowedSet.has(existingBatch)) {
          return jsonResponse({ error: 'Forbidden for this batch' }, 403);
        }
        if (operation === 'update' && record && 'batch_id' in record) {
          const nextBatch = record.batch_id ? String(record.batch_id) : '';
          if (nextBatch && !allowedSet.has(nextBatch)) {
            return jsonResponse({ error: 'Forbidden target batch' }, 403);
          }
        }
      }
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
