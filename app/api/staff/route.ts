import { NextRequest } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { verifyAdminSession, adminCreateStudent, writeAuditLog } from '@/lib/queries';
import {
  createStaffAccount,
  exportDatabaseSnapshotJson,
  getTeacherBatchIds,
  listStaffAccounts,
  updateStaffAccount,
} from '@/lib/queries-v3';
import { hasPermission } from '@/lib/rbac';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

    if (section === 'overview') {
      const batchIds = session.role === 'superadmin' ? null : await getTeacherBatchIds(session.admin_id);
      const [counts, batchRows] = await Promise.all([
        query(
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
      if (session.role !== 'superadmin') return jsonResponse({ error: 'Forbidden' }, 403);
      const staff = await listStaffAccounts();
      return jsonResponse({ staff });
    }

    if (section === 'parents') {
      if (!hasPermission(session, 'parents')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { rows } = await query(
        `SELECT p.*,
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
      const batchIds = session.role === 'superadmin' ? null : await getTeacherBatchIds(session.admin_id);
      const batchesRes =
        batchIds === null
          ? await query(
              `SELECT b.*, c.title AS course_title, COALESCE(ac.full_name, '') AS teacher_name,
                      (SELECT count(*)::int FROM students s WHERE s.batch_id = b.id) AS student_count
               FROM batches b
               LEFT JOIN courses c ON b.course_id = c.id
               LEFT JOIN admin_credentials ac ON b.teacher_id = ac.id
               ORDER BY b.created_at DESC`
            )
          : batchIds.length > 0
            ? await query(
                `SELECT b.*, c.title AS course_title, COALESCE(ac.full_name, '') AS teacher_name,
                        (SELECT count(*)::int FROM students s WHERE s.batch_id = b.id) AS student_count
                 FROM batches b
                 LEFT JOIN courses c ON b.course_id = c.id
                 LEFT JOIN admin_credentials ac ON b.teacher_id = ac.id
                 WHERE b.id = ANY($1::uuid[])
                 ORDER BY b.created_at DESC`,
                [batchIds]
              )
            : { rows: [] };
      const timetableRes = await query(
        `SELECT te.*, b.name AS batch_name, COALESCE(ac.full_name, '') AS teacher_name
         FROM timetable_entries te
         JOIN batches b ON te.batch_id = b.id
         LEFT JOIN admin_credentials ac ON te.teacher_id = ac.id
         ORDER BY array_position(ARRAY['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], te.day_of_week), te.start_time ASC`
      );
      return jsonResponse({ batches: batchesRes.rows, timetable: timetableRes.rows });
    }

    if (section === 'attendance') {
      if (!hasPermission(session, 'attendance')) return jsonResponse({ error: 'Forbidden' }, 403);
      const batchId = req.nextUrl.searchParams.get('batchId') || '';
      const date = req.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
      if (!UUID_RE.test(batchId)) return jsonResponse({ students: [], records: [] });

      if (session.role !== 'superadmin') {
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
      if (!canAssign && !canDoubts && !canFeedback && session.role !== 'superadmin') {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const batchIds = session.role === 'superadmin' ? null : await getTeacherBatchIds(session.admin_id);
      const [assignmentsRes, submissionsRes, doubtsRes, feedbackRes] = await Promise.all([
        canAssign || session.role === 'superadmin'
          ? query(
              `SELECT a.*, b.name AS batch_name,
                      (SELECT count(*)::int FROM assignment_submissions sub WHERE sub.assignment_id = a.id) AS submission_count
               FROM assignments a
               LEFT JOIN batches b ON a.batch_id = b.id
               ORDER BY a.created_at DESC LIMIT 60`
            )
          : Promise.resolve({ rows: [] }),
        canAssign || session.role === 'superadmin'
          ? query(
              `SELECT sub.*, s.full_name AS student_name, a.title AS assignment_title, a.max_marks
               FROM assignment_submissions sub
               JOIN students s ON sub.student_id = s.id
               JOIN assignments a ON sub.assignment_id = a.id
               ORDER BY sub.submitted_at DESC LIMIT 60`
            )
          : Promise.resolve({ rows: [] }),
        canDoubts || session.role === 'superadmin'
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
        canFeedback || session.role === 'superadmin'
          ? query(
              `SELECT f.*, s.full_name AS student_name, COALESCE(ac.full_name, 'Faculty') AS teacher_name
               FROM student_feedback f
               JOIN students s ON f.student_id = s.id
               LEFT JOIN admin_credentials ac ON f.teacher_id = ac.id
               ORDER BY f.created_at DESC LIMIT 60`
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
      if (session.role !== 'superadmin' && !hasPermission(session, 'announcements')) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const { rows } = await query(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100`);
      return jsonResponse({ notifications: rows });
    }

    if (section === 'backup-export') {
      if (session.role !== 'superadmin') return jsonResponse({ error: 'Superadmin only' }, 403);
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

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === 'create-staff') {
      if (session.role !== 'superadmin') return jsonResponse({ error: 'Superadmin only' }, 403);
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
      if (session.role !== 'superadmin') return jsonResponse({ error: 'Superadmin only' }, 403);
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
      if (!UUID_RE.test(String(batch_id || '')) || !attendance_date || !Array.isArray(entries)) {
        return jsonResponse({ error: 'batch_id, attendance_date, and entries[] are required' }, 400);
      }
      if (session.role !== 'superadmin') {
        const allowed = await getTeacherBatchIds(session.admin_id);
        if (!allowed.includes(batch_id)) return jsonResponse({ error: 'Forbidden for this batch' }, 403);
      }
      await withTransaction(async (client) => {
        for (const e of entries) {
          if (!UUID_RE.test(String(e.student_id || ''))) continue;
          const status = ['present', 'absent', 'late', 'excused'].includes(e.status) ? e.status : 'present';
          await client.query(
            `INSERT INTO attendance_records (student_id, batch_id, attendance_date, status, marked_by, remarks)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (student_id, batch_id, attendance_date)
             DO UPDATE SET status = EXCLUDED.status, marked_by = EXCLUDED.marked_by, remarks = EXCLUDED.remarks`,
            [e.student_id, batch_id, attendance_date, status, session.admin_id, String(e.remarks || '')]
          );
        }
      });
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'attendance_records',
        record_id: batch_id,
        details: { attendance_date, count: entries.length },
      }).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (action === 'create-fee') {
      if (!hasPermission(session, 'fees')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { student_id, batch_id, title, amount_due, amount_paid, due_date, receipt_no, payment_method, notes } = body ?? {};
      if (!UUID_RE.test(String(student_id || '')) || !title) {
        return jsonResponse({ error: 'student_id and title are required' }, 400);
      }
      const due = Math.max(0, Number(amount_due || 0));
      const paid = Math.max(0, Number(amount_paid || 0));
      const status = paid >= due && due > 0 ? 'paid' : paid > 0 ? 'partial' : 'pending';
      const { rows } = await query(
        `INSERT INTO fee_records (student_id, batch_id, title, amount_due, amount_paid, due_date, status, receipt_no, payment_method, paid_at, notes, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING *`,
        [
          student_id,
          batch_id && UUID_RE.test(batch_id) ? batch_id : null,
          String(title).trim(),
          due,
          paid,
          due_date || null,
          status,
          String(receipt_no || ''),
          String(payment_method || ''),
          paid > 0 ? new Date().toISOString() : null,
          String(notes || ''),
          session.admin_id,
        ]
      );
      return jsonResponse({ fee: rows[0] }, 201);
    }

    if (action === 'create-parent' || action === 'link-parent-student') {
      if (!hasPermission(session, 'parents')) return jsonResponse({ error: 'Forbidden' }, 403);
      if (action === 'create-parent') {
        const phone = String(body.phone || '').replace(/\D/g, '').slice(-10);
        if (phone.length !== 10) return jsonResponse({ error: 'Valid 10-digit parent mobile required' }, 400);
        const { rows } = await query(
          `INSERT INTO parents (full_name, phone, email, status)
           VALUES ($1, $2, $3, 'active')
           ON CONFLICT (phone) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email
           RETURNING *`,
          [String(body.full_name || 'Parent / Guardian').trim(), phone, String(body.email || '').trim()]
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
        [parent_id, student_id, String(relationship || 'Guardian')]
      );
      return jsonResponse({ ok: true });
    }

    if (action === 'answer-doubt') {
      if (!hasPermission(session, 'doubts')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { id, answer, status } = body ?? {};
      if (!UUID_RE.test(String(id || '')) || !String(answer || '').trim()) {
        return jsonResponse({ error: 'Doubt id and answer are required' }, 400);
      }
      const { rows } = await query(
        `UPDATE doubts SET answer = $1, answered_by = $2, status = $3, answered_at = NOW()
         WHERE id = $4 RETURNING *`,
        [String(answer).trim(), session.admin_id, status === 'closed' ? 'closed' : 'answered', id]
      );
      return jsonResponse({ doubt: rows[0] });
    }

    if (action === 'grade-submission') {
      if (!hasPermission(session, 'assignments')) return jsonResponse({ error: 'Forbidden' }, 403);
      const { id, score, feedback, status } = body ?? {};
      if (!UUID_RE.test(String(id || ''))) return jsonResponse({ error: 'Invalid submission id' }, 400);
      const { rows } = await query(
        `UPDATE assignment_submissions SET score = $1, feedback = $2, status = $3 WHERE id = $4 RETURNING *`,
        [
          score === '' || score === null || score === undefined ? null : Number(score),
          String(feedback || ''),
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
      const { rows } = await query(
        `INSERT INTO student_feedback (student_id, teacher_id, batch_id, category, message)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [
          student_id,
          session.admin_id,
          batch_id && UUID_RE.test(batch_id) ? batch_id : null,
          ['academic', 'behaviour', 'attendance', 'appreciation', 'reminder'].includes(category) ? category : 'academic',
          String(message).trim(),
        ]
      );
      return jsonResponse({ feedback: rows[0] }, 201);
    }

    if (action === 'send-notification') {
      if (session.role !== 'superadmin' && !hasPermission(session, 'announcements')) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const { recipient_type, recipient_id, title, body: msgBody, category } = body ?? {};
      if (!['student', 'parent', 'teacher', 'all'].includes(recipient_type) || !title) {
        return jsonResponse({ error: 'recipient_type and title are required' }, 400);
      }
      const { rows } = await query(
        `INSERT INTO notifications (recipient_type, recipient_id, title, body, category)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [
          recipient_type,
          recipient_id && UUID_RE.test(recipient_id) ? recipient_id : null,
          String(title).trim(),
          String(msgBody || '').trim(),
          String(category || 'general'),
        ]
      );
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

    const body = await req.json().catch(() => ({}));
    const { action, id } = body ?? {};

    if (action === 'update-staff') {
      if (session.role !== 'superadmin') return jsonResponse({ error: 'Superadmin only' }, 403);
      const updated = await updateStaffAccount(id, body);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'admin_credentials',
        record_id: id,
        details: { role: body.role, is_active: body.is_active },
      }).catch(() => {});
      return jsonResponse({ staff: updated });
    }

    if (action === 'update-fee') {
      if (!hasPermission(session, 'fees')) return jsonResponse({ error: 'Forbidden' }, 403);
      if (!UUID_RE.test(String(id || ''))) return jsonResponse({ error: 'Invalid fee id' }, 400);
      const due = Math.max(0, Number(body.amount_due || 0));
      const paid = Math.max(0, Number(body.amount_paid || 0));
      const status =
        body.status && ['pending', 'partial', 'paid', 'overdue'].includes(body.status)
          ? body.status
          : paid >= due && due > 0
            ? 'paid'
            : paid > 0
              ? 'partial'
              : 'pending';
      const { rows } = await query(
        `UPDATE fee_records
         SET amount_due = $1, amount_paid = $2, status = $3,
             receipt_no = $4, payment_method = $5, notes = $6,
             paid_at = CASE WHEN $2 > 0 THEN COALESCE(paid_at, NOW()) ELSE paid_at END,
             updated_by = $7
         WHERE id = $8 RETURNING *`,
        [due, paid, status, String(body.receipt_no || ''), String(body.payment_method || ''), String(body.notes || ''), session.admin_id, id]
      );
      return jsonResponse({ fee: rows[0] });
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

    const type = req.nextUrl.searchParams.get('type');
    const id = req.nextUrl.searchParams.get('id') || '';
    if (!UUID_RE.test(id)) return jsonResponse({ error: 'Invalid id' }, 400);

    if (type === 'fee' && hasPermission(session, 'fees')) {
      await query(`DELETE FROM fee_records WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    if (type === 'parent' && session.role === 'superadmin') {
      await query(`DELETE FROM parents WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    if (type === 'notification' && session.role === 'superadmin') {
      await query(`DELETE FROM notifications WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    if (type === 'doubt' && session.role === 'superadmin') {
      await query(`DELETE FROM doubts WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    if (type === 'feedback' && session.role === 'superadmin') {
      await query(`DELETE FROM student_feedback WHERE id = $1`, [id]);
      return jsonResponse({ ok: true });
    }
    return jsonResponse({ error: 'Forbidden or unsupported delete' }, 403);
  } catch (err) {
    return handleApiError('staff DELETE', err);
  }
}
