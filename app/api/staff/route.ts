import { NextRequest } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { verifyAdminSession, adminCreateStudent, writeAuditLog } from '@/lib/queries';
import {
  adminResetParentPassword,
  createStaffAccount,
  exportDatabaseSnapshotJson,
  getTeacherBatchIds,
  hashAccountPassword,
  listStaffAccounts,
  updateStaffAccount,
} from '@/lib/queries-v3';
import { hasPermission } from '@/lib/rbac';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/api/uploads/')) return val.slice(0, 500);
  if (/^https?:\/\//i.test(val)) return val.slice(0, 500);
  return '';
}

function parseNonNegNumber(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

export async function OPTIONS() {
  return optionsResponse();
}

async function requireStaff(req: NextRequest) {
  const token = getAdminTokenFromReq(req);
  if (!token) return null;
  return verifyAdminSession(token);
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireStaff(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const section = req.nextUrl.searchParams.get('section') || 'overview';
    const isSuper = session.role === 'superadmin';

    if (section === 'overview') {
      const batchIds = isSuper ? null : await getTeacherBatchIds(session.admin_id);
      const [counts, batchRows] = await Promise.all([
        batchIds === null
          ? query(
              `SELECT
                 (SELECT count(*)::int FROM students) AS students,
                 (SELECT count(*)::int FROM students WHERE approval_status = 'pending') AS pending_students,
                 (SELECT count(*)::int FROM parents) AS parents,
                 (SELECT count(*)::int FROM admin_credentials WHERE role IN ('teacher','staff') AND is_active = true) AS teachers,
                 (SELECT count(*)::int FROM batches WHERE status IN ('active','upcoming')) AS batches,
                 (SELECT count(*)::int FROM hero_slides WHERE is_active = true) AS hero_slides,
                 (SELECT count(*)::int FROM doubts WHERE status = 'open') AS open_doubts,
                 (SELECT count(*)::int FROM assignments) AS assignments,
                 (SELECT COALESCE(SUM(amount_due - amount_paid), 0)::float FROM fee_records WHERE amount_due > amount_paid) AS pending_fees,
                 (SELECT COALESCE(SUM(amount_paid), 0)::float FROM fee_records) AS collected_fees,
                 (SELECT count(*)::int FROM enquiries WHERE lower(status) = 'new') AS new_enquiries,
                 (SELECT count(*)::int FROM test_attempts WHERE status = 'submitted') AS test_submissions`
            )
          : query(
              `SELECT
                 (SELECT count(*)::int FROM students WHERE batch_id = ANY($1::uuid[])) AS students,
                 (SELECT count(*)::int FROM batches WHERE id = ANY($1::uuid[]) AND status IN ('active','upcoming')) AS batches,
                 (SELECT count(*)::int FROM doubts WHERE status = 'open' AND (batch_id = ANY($1::uuid[]) OR batch_id IS NULL)) AS open_doubts,
                 (SELECT count(*)::int FROM assignments WHERE batch_id = ANY($1::uuid[]) OR batch_id IS NULL) AS assignments,
                 (SELECT count(*)::int FROM test_attempts a
                   JOIN students s ON a.student_user_id = s.id
                   WHERE a.status = 'submitted' AND s.batch_id = ANY($1::uuid[])) AS test_submissions`,
              [batchIds]
            ),
        batchIds === null
          ? query(
              `SELECT b.*, c.title AS course_title, COALESCE(ac.full_name, '') AS teacher_name,
                      (SELECT count(*)::int FROM students s WHERE s.batch_id = b.id) AS student_count
               FROM batches b
               LEFT JOIN courses c ON b.course_id = c.id
               LEFT JOIN admin_credentials ac ON b.teacher_id = ac.id
               ORDER BY b.created_at DESC`
            )
          : batchIds.length > 0
            ? query(
                `SELECT b.*, c.title AS course_title, COALESCE(ac.full_name, '') AS teacher_name,
                        (SELECT count(*)::int FROM students s WHERE s.batch_id = b.id) AS student_count
                 FROM batches b
                 LEFT JOIN courses c ON b.course_id = c.id
                 LEFT JOIN admin_credentials ac ON b.teacher_id = ac.id
                 WHERE b.id = ANY($1::uuid[])
                 ORDER BY b.created_at DESC`,
                [batchIds]
              )
            : Promise.resolve({ rows: [] }),
      ]);
      return jsonResponse({ counts: counts.rows[0], batches: batchRows.rows });
    }

    if (section === 'staff') {
      if (!isSuper) return jsonResponse({ error: 'Forbidden' }, 403);
      const staff = await listStaffAccounts();
      return jsonResponse({ staff });
    }

    if (section === 'batch-students') {
      const canRead =
        isSuper ||
        hasPermission(session, 'students') ||
        hasPermission(session, 'attendance') ||
        hasPermission(session, 'feedback') ||
        hasPermission(session, 'assignments') ||
        hasPermission(session, 'doubts');
      if (!canRead) return jsonResponse({ error: 'Forbidden' }, 403);

      const batchIds = isSuper ? null : await getTeacherBatchIds(session.admin_id);
      if (batchIds !== null && batchIds.length === 0) {
        return jsonResponse({ students: [] });
      }
      const { rows } =
        batchIds === null
          ? await query(
              `SELECT id, full_name, roll_number, class_label, batch_id
               FROM students WHERE status = 'active' ORDER BY full_name ASC LIMIT 1000`
            )
          : await query(
              `SELECT id, full_name, roll_number, class_label, batch_id
               FROM students WHERE status = 'active' AND batch_id = ANY($1::uuid[])
               ORDER BY full_name ASC LIMIT 1000`,
              [batchIds]
            );
      return jsonResponse({ students: rows });
    }

    if (section === 'parents') {
      if (!hasPermission(session, 'parents')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { rows } = await query(
        `SELECT p.id, p.full_name, p.phone, p.email, p.status, p.created_at, p.updated_at,
                (p.password_hash IS NOT NULL AND p.password_hash <> '') AS has_password,
                COALESCE(json_agg(json_build_object('id', s.id, 'full_name', s.full_name, 'class_label', s.class_label, 'relationship', ps.relationship))
                  FILTER (WHERE s.id IS NOT NULL), '[]') AS children
         FROM parents p
         LEFT JOIN parent_students ps ON ps.parent_id = p.id
         LEFT JOIN students s ON ps.student_id = s.id
         GROUP BY p.id
         ORDER BY p.created_at DESC`
      );
      return jsonResponse({ parents: rows });
    }

    if (section === 'batches') {
      const batchIds = isSuper ? null : await getTeacherBatchIds(session.admin_id);
      const [batchesRes, timetableRes, teachersRes] = await Promise.all([
        batchIds === null
          ? query(
              `SELECT b.*, c.title AS course_title, COALESCE(ac.full_name, '') AS teacher_name,
                      (SELECT count(*)::int FROM students s WHERE s.batch_id = b.id) AS student_count
               FROM batches b
               LEFT JOIN courses c ON b.course_id = c.id
               LEFT JOIN admin_credentials ac ON b.teacher_id = ac.id
               ORDER BY b.created_at DESC`
            )
          : batchIds.length > 0
            ? query(
                `SELECT b.*, c.title AS course_title, COALESCE(ac.full_name, '') AS teacher_name,
                        (SELECT count(*)::int FROM students s WHERE s.batch_id = b.id) AS student_count
                 FROM batches b
                 LEFT JOIN courses c ON b.course_id = c.id
                 LEFT JOIN admin_credentials ac ON b.teacher_id = ac.id
                 WHERE b.id = ANY($1::uuid[])
                 ORDER BY b.created_at DESC`,
                [batchIds]
              )
            : Promise.resolve({ rows: [] }),
        batchIds === null
          ? query(
              `SELECT te.*, b.name AS batch_name, COALESCE(ac.full_name, '') AS teacher_name
               FROM timetable_entries te
               JOIN batches b ON te.batch_id = b.id
               LEFT JOIN admin_credentials ac ON te.teacher_id = ac.id
               ORDER BY array_position(ARRAY['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], te.day_of_week), te.start_time ASC`
            )
          : batchIds.length > 0
            ? query(
                `SELECT te.*, b.name AS batch_name, COALESCE(ac.full_name, '') AS teacher_name
                 FROM timetable_entries te
                 JOIN batches b ON te.batch_id = b.id
                 LEFT JOIN admin_credentials ac ON te.teacher_id = ac.id
                 WHERE te.batch_id = ANY($1::uuid[])
                 ORDER BY array_position(ARRAY['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], te.day_of_week), te.start_time ASC`,
                [batchIds]
              )
            : Promise.resolve({ rows: [] }),
        isSuper
          ? query(
              `SELECT id, full_name, role FROM admin_credentials
               WHERE is_active = true ORDER BY full_name ASC`
            )
          : Promise.resolve({ rows: [] }),
      ]);
      return jsonResponse({
        batches: batchesRes.rows,
        timetable: timetableRes.rows,
        teachers: teachersRes.rows,
      });
    }

    if (section === 'attendance') {
      if (!hasPermission(session, 'attendance')) return jsonResponse({ error: 'Forbidden' }, 403);
      const batchId = req.nextUrl.searchParams.get('batchId') || '';
      const date = req.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
      if (!UUID_RE.test(batchId)) return jsonResponse({ students: [], records: [] });
      if (!DATE_RE.test(date)) return jsonResponse({ error: 'Invalid date format (YYYY-MM-DD)' }, 400);

      if (!isSuper) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (!allowed.includes(batchId)) return jsonResponse({ error: 'Forbidden for this batch' }, 403);
      }

      const [studentsRes, recordsRes] = await Promise.all([
        query(
          `SELECT id, full_name, roll_number, phone, class_label FROM students
           WHERE batch_id = $1 AND status = 'active' ORDER BY full_name ASC`,
          [batchId]
        ),
        query(
          `SELECT student_id, status, remarks FROM attendance_records
           WHERE batch_id = $1 AND attendance_date = $2`,
          [batchId, date]
        ),
      ]);
      return jsonResponse({ students: studentsRes.rows, records: recordsRes.rows });
    }

    if (section === 'attendance-report') {
      if (!hasPermission(session, 'attendance')) return jsonResponse({ error: 'Forbidden' }, 403);
      const batchId = req.nextUrl.searchParams.get('batchId') || '';
      if (!UUID_RE.test(batchId)) return jsonResponse({ summary: [], recent: [] });

      if (!isSuper) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (!allowed.includes(batchId)) return jsonResponse({ error: 'Forbidden for this batch' }, 403);
      }

      const [summaryRes, recentRes] = await Promise.all([
        query(
          `SELECT s.id AS student_id,
                  s.full_name,
                  s.roll_number,
                  COUNT(ar.id)::int AS total_days,
                  COUNT(ar.id) FILTER (WHERE ar.status = 'present')::int AS present_days,
                  COUNT(ar.id) FILTER (WHERE ar.status = 'absent')::int AS absent_days,
                  COUNT(ar.id) FILTER (WHERE ar.status = 'late')::int AS late_days,
                  COUNT(ar.id) FILTER (WHERE ar.status = 'excused')::int AS excused_days,
                  CASE
                    WHEN COUNT(ar.id) > 0 THEN ROUND(
                      (COUNT(ar.id) FILTER (WHERE ar.status IN ('present','late'))::numeric / COUNT(ar.id)) * 100
                    )::int
                    ELSE 0
                  END AS pct
           FROM students s
           LEFT JOIN attendance_records ar ON ar.student_id = s.id AND ar.batch_id = $1
           WHERE s.batch_id = $1 AND s.status = 'active'
           GROUP BY s.id, s.full_name, s.roll_number
           ORDER BY s.full_name ASC`,
          [batchId]
        ),
        query(
          `SELECT attendance_date,
                  COUNT(*)::int AS total_marked,
                  COUNT(*) FILTER (WHERE status IN ('present','late'))::int AS present_count,
                  COUNT(*) FILTER (WHERE status = 'absent')::int AS absent_count
           FROM attendance_records
           WHERE batch_id = $1
           GROUP BY attendance_date
           ORDER BY attendance_date DESC
           LIMIT 30`,
          [batchId]
        ),
      ]);

      return jsonResponse({ summary: summaryRes.rows, recent: recentRes.rows });
    }

    if (section === 'fees') {
      if (!hasPermission(session, 'fees')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { rows } = await query(
        `SELECT f.*, s.full_name AS student_name, s.phone AS student_phone,
                s.class_label, b.name AS batch_name
         FROM fee_records f
         JOIN students s ON f.student_id = s.id
         LEFT JOIN batches b ON f.batch_id = b.id
         ORDER BY f.due_date DESC NULLS LAST, f.created_at DESC`
      );
      return jsonResponse({ fees: rows });
    }

    if (section === 'academics') {
      const canAssign = hasPermission(session, 'assignments');
      const canDoubts = hasPermission(session, 'doubts');
      const canFeedback = hasPermission(session, 'feedback');
      if (!canAssign && !canDoubts && !canFeedback && !isSuper) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const batchIds = isSuper ? null : await getTeacherBatchIds(session.admin_id);
      const [assignmentsRes, submissionsRes, doubtsRes, feedbackRes] = await Promise.all([
        canAssign || isSuper
          ? batchIds === null
            ? query(
                `SELECT a.*, b.name AS batch_name,
                        (SELECT count(*)::int FROM assignment_submissions sub WHERE sub.assignment_id = a.id) AS submission_count
                 FROM assignments a
                 LEFT JOIN batches b ON a.batch_id = b.id
                 ORDER BY a.created_at DESC LIMIT 60`
              )
            : query(
                `SELECT a.*, b.name AS batch_name,
                        (SELECT count(*)::int FROM assignment_submissions sub WHERE sub.assignment_id = a.id) AS submission_count
                 FROM assignments a
                 LEFT JOIN batches b ON a.batch_id = b.id
                 WHERE a.batch_id = ANY($1::uuid[]) OR a.created_by = $2
                 ORDER BY a.created_at DESC LIMIT 60`,
                [batchIds, session.admin_id]
              )
          : Promise.resolve({ rows: [] }),
        canAssign || isSuper
          ? batchIds === null
            ? query(
                `SELECT sub.*, s.full_name AS student_name, a.title AS assignment_title, a.max_marks, a.batch_id
                 FROM assignment_submissions sub
                 JOIN students s ON sub.student_id = s.id
                 JOIN assignments a ON sub.assignment_id = a.id
                 ORDER BY sub.submitted_at DESC LIMIT 60`
              )
            : query(
                `SELECT sub.*, s.full_name AS student_name, a.title AS assignment_title, a.max_marks, a.batch_id
                 FROM assignment_submissions sub
                 JOIN students s ON sub.student_id = s.id
                 JOIN assignments a ON sub.assignment_id = a.id
                 WHERE a.batch_id = ANY($1::uuid[]) OR a.created_by = $2
                 ORDER BY sub.submitted_at DESC LIMIT 60`,
                [batchIds, session.admin_id]
              )
          : Promise.resolve({ rows: [] }),
        canDoubts || isSuper
          ? batchIds === null
            ? query(
                `SELECT d.*, s.full_name AS student_name, s.class_label, b.name AS batch_name,
                        COALESCE(ac.full_name, '') AS answered_by_name
                 FROM doubts d
                 JOIN students s ON d.student_id = s.id
                 LEFT JOIN batches b ON d.batch_id = b.id
                 LEFT JOIN admin_credentials ac ON d.answered_by = ac.id
                 ORDER BY d.status = 'open' DESC, d.created_at DESC LIMIT 80`
              )
            : query(
                `SELECT d.*, s.full_name AS student_name, s.class_label, b.name AS batch_name,
                        COALESCE(ac.full_name, '') AS answered_by_name
                 FROM doubts d
                 JOIN students s ON d.student_id = s.id
                 LEFT JOIN batches b ON d.batch_id = b.id
                 LEFT JOIN admin_credentials ac ON d.answered_by = ac.id
                 WHERE d.batch_id = ANY($1::uuid[]) OR d.batch_id IS NULL
                 ORDER BY d.status = 'open' DESC, d.created_at DESC LIMIT 80`,
                [batchIds]
              )
          : Promise.resolve({ rows: [] }),
        canFeedback || isSuper
          ? batchIds === null
            ? query(
                `SELECT f.*, s.full_name AS student_name, COALESCE(ac.full_name, 'Faculty') AS teacher_name
                 FROM student_feedback f
                 JOIN students s ON f.student_id = s.id
                 LEFT JOIN admin_credentials ac ON f.teacher_id = ac.id
                 ORDER BY f.created_at DESC LIMIT 60`
              )
            : query(
                `SELECT f.*, s.full_name AS student_name, COALESCE(ac.full_name, 'Faculty') AS teacher_name
                 FROM student_feedback f
                 JOIN students s ON f.student_id = s.id
                 LEFT JOIN admin_credentials ac ON f.teacher_id = ac.id
                 WHERE f.teacher_id = $2 OR f.batch_id = ANY($1::uuid[]) OR s.batch_id = ANY($1::uuid[])
                 ORDER BY f.created_at DESC LIMIT 60`,
                [batchIds, session.admin_id]
              )
          : Promise.resolve({ rows: [] }),
      ]);
      return jsonResponse({
        assignments: assignmentsRes.rows,
        submissions: submissionsRes.rows,
        doubts: doubtsRes.rows,
        feedback: feedbackRes.rows,
      });
    }

    if (section === 'notifications') {
      if (!isSuper && !hasPermission(session, 'announcements')) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const { rows } = await query(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100`);
      return jsonResponse({ notifications: rows });
    }

    if (section === 'backup-export') {
      if (!isSuper) return jsonResponse({ error: 'Superadmin only' }, 403);
      const snapshot = await exportDatabaseSnapshotJson();
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'export',
        table_name: 'database_snapshot',
        record_id: null,
        details: { tables: Object.keys(snapshot.tables).length },
      }).catch(() => {});
      return jsonResponse(snapshot);
    }

    return jsonResponse({ error: 'Unknown section' }, 400);
  } catch (err) {
    return handleApiError('staff GET', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStaff(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const isSuper = session.role === 'superadmin';
    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === 'create-staff') {
      if (!isSuper) return jsonResponse({ error: 'Superadmin only' }, 403);
      if (!body.email || !body.full_name || !body.password || String(body.password).length < 8) {
        return jsonResponse({ error: 'Name, email, and password (min 8 chars) are required' }, 400);
      }
      const created = await createStaffAccount({
        email: body.email,
        password: body.password,
        full_name: body.full_name,
        role: ['superadmin', 'teacher', 'staff'].includes(body.role) ? body.role : 'teacher',
        permissions: Array.isArray(body.permissions) ? body.permissions : [],
        phone: body.phone || '',
        assigned_subjects: Array.isArray(body.assigned_subjects) ? body.assigned_subjects : [],
        batch_ids: Array.isArray(body.batch_ids) ? body.batch_ids : [],
      });
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'insert',
        table_name: 'admin_credentials',
        record_id: created.id,
        details: { role: created.role, email: created.email },
      }).catch(() => {});
      return jsonResponse({ staff: created }, 201);
    }

    if (action === 'approve-enquiry') {
      if (!isSuper) return jsonResponse({ error: 'Superadmin only' }, 403);
      const { enquiry_id, batch_id, roll_number, guardian_phone } = body ?? {};
      if (!UUID_RE.test(String(enquiry_id || ''))) {
        return jsonResponse({ error: 'Invalid enquiry id' }, 400);
      }
      const enqRes = await query(`SELECT * FROM enquiries WHERE id = $1`, [enquiry_id]);
      const enq = enqRes.rows[0];
      if (!enq) return jsonResponse({ error: 'Enquiry not found' }, 404);

      const safeEmail =
        (enq.email && enq.email.trim()) ||
        `student-${String(enq.mobile || Date.now()).replace(/\D/g, '').slice(-10)}@ssc.local`;

      const student = await adminCreateStudent({
        email: safeEmail,
        full_name: enq.student_name,
        phone: enq.mobile || '',
        class_label: enq.class_interested || '',
        guardian_name: enq.parent_name || '',
        guardian_phone: guardian_phone || enq.mobile || '',
        roll_number: roll_number || '',
        batch_id: batch_id && UUID_RE.test(batch_id) ? batch_id : null,
        approval_status: 'approved',
        status: 'active',
        notes: `Approved from enquiry (${enq.source_page || 'website'})`,
      });
      await query(`UPDATE enquiries SET status = 'Converted' WHERE id = $1`, [enquiry_id]);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'approve',
        table_name: 'enquiries',
        record_id: enquiry_id,
        details: { student_id: student.id },
      }).catch(() => {});
      return jsonResponse({ student }, 201);
    }

    if (action === 'mark-attendance') {
      if (!hasPermission(session, 'attendance')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { batch_id, attendance_date, entries } = body ?? {};
      if (!UUID_RE.test(String(batch_id || '')) || !DATE_RE.test(String(attendance_date || '')) || !Array.isArray(entries)) {
        return jsonResponse({ error: 'batch_id, attendance_date (YYYY-MM-DD), and entries[] are required' }, 400);
      }
      if (!isSuper) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (!allowed.includes(batch_id)) return jsonResponse({ error: 'Forbidden for this batch' }, 403);
      }

      const validStudentsRes = await query(
        `SELECT id FROM students WHERE batch_id = $1 AND status = 'active'`,
        [batch_id]
      );
      const validIds = new Set<string>(validStudentsRes.rows.map((r: any) => r.id));

      let markedCount = 0;
      await withTransaction(async (client) => {
        for (const e of entries) {
          if (!UUID_RE.test(String(e.student_id || '')) || !validIds.has(e.student_id)) continue;
          const status = ['present', 'absent', 'late', 'excused'].includes(e.status) ? e.status : 'present';
          await client.query(
            `INSERT INTO attendance_records (student_id, batch_id, attendance_date, status, marked_by, remarks)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (student_id, batch_id, attendance_date)
             DO UPDATE SET status = EXCLUDED.status, marked_by = EXCLUDED.marked_by, remarks = EXCLUDED.remarks`,
            [e.student_id, batch_id, attendance_date, status, session.admin_id, String(e.remarks || '').slice(0, 300)]
          );
          markedCount += 1;
        }
      });
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'attendance_records',
        record_id: batch_id,
        details: { attendance_date, count: markedCount },
      }).catch(() => {});
      return jsonResponse({ ok: true, count: markedCount });
    }

    if (action === 'create-fee') {
      if (!hasPermission(session, 'fees')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { student_id, batch_id, title, amount_due, amount_paid, due_date, receipt_no, payment_method, notes } = body ?? {};
      if (!UUID_RE.test(String(student_id || '')) || !String(title || '').trim()) {
        return jsonResponse({ error: 'student_id and title are required' }, 400);
      }
      const due = parseNonNegNumber(amount_due ?? 0);
      const paid = parseNonNegNumber(amount_paid ?? 0);
      if (due === null || paid === null) {
        return jsonResponse({ error: 'Fee amounts must be valid non-negative numbers' }, 400);
      }
      if (due_date && !DATE_RE.test(String(due_date))) {
        return jsonResponse({ error: 'Due date must be YYYY-MM-DD' }, 400);
      }
      const stuRes = await query(`SELECT id, batch_id FROM students WHERE id = $1`, [student_id]);
      if (!stuRes.rows[0]) return jsonResponse({ error: 'Student not found' }, 404);

      const resolvedBatch = batch_id && UUID_RE.test(batch_id) ? batch_id : stuRes.rows[0].batch_id || null;
      const status =
        due > 0 && paid >= due ? 'paid' : paid > 0 ? 'partial' : due === 0 ? 'paid' : 'pending';
      const { rows } = await query(
        `INSERT INTO fee_records (student_id, batch_id, title, amount_due, amount_paid, due_date, status, receipt_no, payment_method, paid_at, notes, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING *`,
        [
          student_id,
          resolvedBatch,
          String(title).trim().slice(0, 140),
          due,
          paid,
          due_date || null,
          status,
          String(receipt_no || '').trim().slice(0, 80),
          String(payment_method || '').trim().slice(0, 60),
          paid > 0 ? new Date().toISOString() : null,
          String(notes || '').trim().slice(0, 500),
          session.admin_id,
        ]
      );
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'insert',
        table_name: 'fee_records',
        record_id: rows[0]?.id || null,
        details: { student_id, amount_due: due, amount_paid: paid, status },
      }).catch(() => {});
      return jsonResponse({ fee: rows[0] }, 201);
    }

    if (action === 'create-parent' || action === 'link-parent-student') {
      if (!hasPermission(session, 'parents')) return jsonResponse({ error: 'Forbidden' }, 403);
      if (action === 'create-parent') {
        const phone = String(body.phone || '').replace(/\D/g, '').slice(-10);
        if (!/^[6-9]\d{9}$/.test(phone)) return jsonResponse({ error: 'Valid 10-digit Indian parent mobile required' }, 400);
        const rawPw = typeof body.password === 'string' ? body.password.trim() : '';
        if (rawPw && rawPw.length < 6) {
          return jsonResponse({ error: 'Password must be at least 6 characters if provided' }, 400);
        }
        const pwHash = rawPw ? hashAccountPassword(rawPw) : null;
        const { rows } = await query(
          pwHash
            ? `INSERT INTO parents (full_name, phone, email, status, password_hash)
               VALUES ($1, $2, $3, 'active', $4)
               ON CONFLICT (phone) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, password_hash = EXCLUDED.password_hash, updated_at = NOW()
               RETURNING id, full_name, phone, email, status, created_at, updated_at, (password_hash IS NOT NULL AND password_hash <> '') AS has_password`
            : `INSERT INTO parents (full_name, phone, email, status)
               VALUES ($1, $2, $3, 'active')
               ON CONFLICT (phone) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, updated_at = NOW()
               RETURNING id, full_name, phone, email, status, created_at, updated_at, (password_hash IS NOT NULL AND password_hash <> '') AS has_password`,
          pwHash
            ? [String(body.full_name || 'Parent / Guardian').trim().slice(0, 120), phone, String(body.email || '').trim().slice(0, 200), pwHash]
            : [String(body.full_name || 'Parent / Guardian').trim().slice(0, 120), phone, String(body.email || '').trim().slice(0, 200)]
        );
        return jsonResponse({ parent: rows[0] }, 201);
      }
      const { parent_id, student_id, relationship } = body ?? {};
      if (!UUID_RE.test(String(parent_id || '')) || !UUID_RE.test(String(student_id || ''))) {
        return jsonResponse({ error: 'Invalid parent_id or student_id' }, 400);
      }
      await query(
        `INSERT INTO parent_students (parent_id, student_id, relationship)
         VALUES ($1, $2, $3) ON CONFLICT (parent_id, student_id) DO UPDATE SET relationship = EXCLUDED.relationship`,
        [parent_id, student_id, String(relationship || 'Guardian').trim().slice(0, 60)]
      );
      return jsonResponse({ ok: true });
    }

    if (action === 'create-assignment') {
      if (!hasPermission(session, 'assignments')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { batch_id, subject, title, description, attachment_url, due_date, max_marks, published } = body ?? {};
      if (!String(title || '').trim()) {
        return jsonResponse({ error: 'Assignment title is required' }, 400);
      }
      let targetBatch: string | null = null;
      if (batch_id && String(batch_id).trim()) {
        if (!UUID_RE.test(String(batch_id))) return jsonResponse({ error: 'Invalid batch_id' }, 400);
        targetBatch = String(batch_id);
      }
      if (!isSuper) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (!targetBatch || !allowed.includes(targetBatch)) {
          return jsonResponse({ error: 'Teachers must select one of their assigned batches' }, 403);
        }
      }
      const safeUrl = sanitizeUrl(attachment_url);
      if (attachment_url && String(attachment_url).trim() && !safeUrl) {
        return jsonResponse({ error: 'Attachment URL must be https://, http://, or /api/uploads/...' }, 400);
      }
      if (due_date && !DATE_RE.test(String(due_date))) {
        return jsonResponse({ error: 'Due date must be YYYY-MM-DD' }, 400);
      }
      const marks = parseNonNegNumber(max_marks ?? 10);
      const { rows } = await query(
        `INSERT INTO assignments (batch_id, subject, title, description, attachment_url, due_date, max_marks, created_by, published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          targetBatch,
          String(subject || '').trim().slice(0, 100),
          String(title).trim().slice(0, 200),
          String(description || '').trim().slice(0, 3000),
          safeUrl,
          due_date || null,
          marks === null || marks === 0 ? 10 : marks,
          session.admin_id,
          published !== false,
        ]
      );
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'insert',
        table_name: 'assignments',
        record_id: rows[0]?.id || null,
        details: { batch_id: targetBatch, title: rows[0]?.title },
      }).catch(() => {});
      return jsonResponse({ assignment: rows[0] }, 201);
    }

    if (action === 'answer-doubt') {
      if (!hasPermission(session, 'doubts')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { id, answer, status } = body ?? {};
      if (!UUID_RE.test(String(id || '')) || !String(answer || '').trim()) {
        return jsonResponse({ error: 'Doubt id and answer are required' }, 400);
      }
      const existingRes = await query(`SELECT id, batch_id FROM doubts WHERE id = $1`, [id]);
      const existing = existingRes.rows[0];
      if (!existing) return jsonResponse({ error: 'Doubt not found' }, 404);
      if (!isSuper && existing.batch_id) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (!allowed.includes(existing.batch_id)) {
          return jsonResponse({ error: 'Forbidden: doubt belongs to another batch' }, 403);
        }
      }
      const { rows } = await query(
        `UPDATE doubts SET answer = $1, answered_by = $2, status = $3, answered_at = NOW()
         WHERE id = $4 RETURNING *`,
        [String(answer).trim().slice(0, 3000), session.admin_id, status === 'closed' ? 'closed' : 'answered', id]
      );
      return jsonResponse({ doubt: rows[0] });
    }

    if (action === 'grade-submission') {
      if (!hasPermission(session, 'assignments')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { id, score, feedback, status } = body ?? {};
      if (!UUID_RE.test(String(id || ''))) return jsonResponse({ error: 'Invalid submission id' }, 400);

      const subCheck = await query(
        `SELECT sub.id, a.batch_id, a.created_by, a.max_marks
         FROM assignment_submissions sub
         JOIN assignments a ON sub.assignment_id = a.id
         WHERE sub.id = $1`,
        [id]
      );
      const subRow = subCheck.rows[0];
      if (!subRow) return jsonResponse({ error: 'Submission not found' }, 404);
      if (!isSuper) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (subRow.created_by !== session.admin_id && (!subRow.batch_id || !allowed.includes(subRow.batch_id))) {
          return jsonResponse({ error: 'Forbidden: submission belongs to another batch' }, 403);
        }
      }

      let parsedScore: number | null = null;
      if (score !== '' && score !== null && score !== undefined) {
        parsedScore = parseNonNegNumber(score);
        if (parsedScore === null) {
          return jsonResponse({ error: 'Score must be a valid non-negative number' }, 400);
        }
      }

      const { rows } = await query(
        `UPDATE assignment_submissions SET score = $1, feedback = $2, status = $3 WHERE id = $4 RETURNING *`,
        [
          parsedScore,
          String(feedback || '').trim().slice(0, 1500),
          ['submitted', 'reviewed', 'resubmit'].includes(status) ? status : 'reviewed',
          id,
        ]
      );
      return jsonResponse({ submission: rows[0] });
    }

    if (action === 'post-feedback') {
      if (!hasPermission(session, 'feedback')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { student_id, batch_id, category, message } = body ?? {};
      if (!UUID_RE.test(String(student_id || '')) || !String(message || '').trim()) {
        return jsonResponse({ error: 'student_id and message are required' }, 400);
      }
      const stuRes = await query(`SELECT id, batch_id FROM students WHERE id = $1`, [student_id]);
      const student = stuRes.rows[0];
      if (!student) return jsonResponse({ error: 'Student not found' }, 404);
      if (!isSuper) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (!student.batch_id || !allowed.includes(student.batch_id)) {
          return jsonResponse({ error: 'Forbidden: student is outside your assigned batches' }, 403);
        }
      }
      const resolvedBatch = batch_id && UUID_RE.test(batch_id) ? batch_id : student.batch_id || null;
      const { rows } = await query(
        `INSERT INTO student_feedback (student_id, teacher_id, batch_id, category, message)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [
          student_id,
          session.admin_id,
          resolvedBatch,
          ['academic', 'behaviour', 'attendance', 'appreciation', 'reminder'].includes(category) ? category : 'academic',
          String(message).trim().slice(0, 2000),
        ]
      );
      return jsonResponse({ feedback: rows[0] }, 201);
    }

    if (action === 'send-notification') {
      if (!isSuper && !hasPermission(session, 'announcements')) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const { recipient_type, recipient_id, title, body: msgBody, category } = body ?? {};
      if (!['student', 'parent', 'teacher', 'all'].includes(recipient_type) || !String(title || '').trim()) {
        return jsonResponse({ error: 'recipient_type and title are required' }, 400);
      }
      const { rows } = await query(
        `INSERT INTO notifications (recipient_type, recipient_id, title, body, category)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [
          recipient_type,
          recipient_id && UUID_RE.test(recipient_id) ? recipient_id : null,
          String(title).trim().slice(0, 200),
          String(msgBody || '').trim().slice(0, 2000),
          String(category || 'general').trim().slice(0, 60),
        ]
      );
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'insert',
        table_name: 'notifications',
        record_id: rows[0]?.id || null,
        details: { recipient_type, title: rows[0]?.title },
      }).catch(() => {});
      return jsonResponse({ notification: rows[0] }, 201);
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    return handleApiError('staff POST', err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireStaff(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const isSuper = session.role === 'superadmin';
    const body = await req.json().catch(() => ({}));
    const { action, id } = body ?? {};

    if (action === 'update-staff') {
      if (!isSuper) return jsonResponse({ error: 'Superadmin only' }, 403);
      const updated = await updateStaffAccount(id, body);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'admin_credentials',
        record_id: id,
        details: { role: body.role, is_active: body.is_active, updated_permissions: Array.isArray(body.permissions) },
      }).catch(() => {});
      return jsonResponse({ staff: updated });
    }

    if (action === 'assign-batch-teacher') {
      if (!isSuper) return jsonResponse({ error: 'Superadmin only' }, 403);
      const { batch_id, teacher_id } = body ?? {};
      if (!UUID_RE.test(String(batch_id || ''))) return jsonResponse({ error: 'Invalid batch_id' }, 400);
      const tid = teacher_id && UUID_RE.test(String(teacher_id)) ? String(teacher_id) : null;
      const { rows } = await query(
        `UPDATE batches SET teacher_id = $1 WHERE id = $2 RETURNING id, name, teacher_id`,
        [tid, batch_id]
      );
      if (!rows[0]) return jsonResponse({ error: 'Batch not found' }, 404);
      if (tid) {
        await query(
          `INSERT INTO teacher_batches (teacher_id, batch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [tid, batch_id]
        ).catch(() => {});
      }
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'batches',
        record_id: batch_id,
        details: { teacher_id: tid },
      }).catch(() => {});
      return jsonResponse({ batch: rows[0] });
    }

    if (action === 'update-fee') {
      if (!hasPermission(session, 'fees')) return jsonResponse({ error: 'Forbidden' }, 403);
      if (!UUID_RE.test(String(id || ''))) return jsonResponse({ error: 'Invalid fee id' }, 400);
      const due = parseNonNegNumber(body.amount_due ?? 0);
      const paid = parseNonNegNumber(body.amount_paid ?? 0);
      if (due === null || paid === null) {
        return jsonResponse({ error: 'Fee amounts must be valid non-negative numbers' }, 400);
      }
      const status =
        body.status && ['pending', 'partial', 'paid', 'overdue'].includes(body.status)
          ? body.status
          : due > 0 && paid >= due
            ? 'paid'
            : paid > 0
              ? 'partial'
              : 'pending';
      const { rows } = await query(
        `UPDATE fee_records
         SET amount_due = $1::numeric, amount_paid = $2::numeric, status = $3,
             receipt_no = $4, payment_method = $5, notes = $6,
             paid_at = CASE WHEN $2::numeric > 0 THEN COALESCE(paid_at, NOW()) ELSE paid_at END,
             updated_by = $7
         WHERE id = $8 RETURNING *`,
        [
          due,
          paid,
          status,
          String(body.receipt_no || '').trim().slice(0, 80),
          String(body.payment_method || '').trim().slice(0, 60),
          String(body.notes || '').trim().slice(0, 500),
          session.admin_id,
          id,
        ]
      );
      if (!rows[0]) return jsonResponse({ error: 'Fee record not found' }, 404);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'fee_records',
        record_id: id,
        details: { amount_due: due, amount_paid: paid, status },
      }).catch(() => {});
      return jsonResponse({ fee: rows[0] });
    }

    if (action === 'reset-parent-password') {
      if (!hasPermission(session, 'parents')) return jsonResponse({ error: 'Forbidden' }, 403);
      if (!UUID_RE.test(String(id || ''))) return jsonResponse({ error: 'Invalid parent id' }, 400);
      await adminResetParentPassword(String(id), String(body.newPassword || ''));
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'parents',
        record_id: String(id),
        details: { action: 'reset-parent-password' },
      }).catch(() => {});
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    return handleApiError('staff PATCH', err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireStaff(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const isSuper = session.role === 'superadmin';
    const type = req.nextUrl.searchParams.get('type');
    const id = req.nextUrl.searchParams.get('id') || '';
    if (!UUID_RE.test(id)) return jsonResponse({ error: 'Invalid id' }, 400);

    if (type === 'fee' && hasPermission(session, 'fees')) {
      await query(`DELETE FROM fee_records WHERE id = $1`, [id]);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'delete',
        table_name: 'fee_records',
        record_id: id,
        details: {},
      }).catch(() => {});
      return jsonResponse({ ok: true });
    }
    if (type === 'assignment' && hasPermission(session, 'assignments')) {
      const checkRes = await query(`SELECT id, batch_id, created_by FROM assignments WHERE id = $1`, [id]);
      const asn = checkRes.rows[0];
      if (!asn) return jsonResponse({ error: 'Assignment not found' }, 404);
      if (!isSuper) {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (asn.created_by !== session.admin_id && (!asn.batch_id || !allowed.includes(asn.batch_id))) {
          return jsonResponse({ error: 'Forbidden for this assignment' }, 403);
        }
      }
      await query(`DELETE FROM assignments WHERE id = $1`, [id]);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'delete',
        table_name: 'assignments',
        record_id: id,
        details: {},
      }).catch(() => {});
      return jsonResponse({ ok: true });
    }
    if (type === 'parent' && isSuper) {
      await query(`DELETE FROM parents WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    if (type === 'notification' && isSuper) {
      await query(`DELETE FROM notifications WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    if (type === 'doubt' && isSuper) {
      await query(`DELETE FROM doubts WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    if (type === 'feedback' && isSuper) {
      await query(`DELETE FROM student_feedback WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    return jsonResponse({ error: 'Forbidden or unsupported delete' }, 403);
  } catch (err) {
    return handleApiError('staff DELETE', err);
  }
}
