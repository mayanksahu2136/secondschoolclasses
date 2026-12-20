import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { verifyStudentSession } from '@/lib/queries';
import { getStudentPortalExtendedData, toggleSavedResource } from '@/lib/queries-v3';
import { getStudentTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeSubmissionUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/api/uploads/')) return val.slice(0, 500);
  if (/^https?:\/\//i.test(val)) return val.slice(0, 500);
  return '';
}

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const token = getStudentTokenFromReq(req);
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);
    const student = await verifyStudentSession(token);
    if (!student) return jsonResponse({ error: 'Session expired' }, 401);

    const data = await getStudentPortalExtendedData(student.id, (student as any).batch_id || null);
    return jsonResponse({ student, ...data });
  } catch (err) {
    return handleApiError('student/portal GET', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = getStudentTokenFromReq(req);
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);
    const student = await verifyStudentSession(token);
    if (!student) return jsonResponse({ error: 'Session expired' }, 401);

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === 'submit-assignment') {
      const { assignment_id, submission_text, file_url } = body ?? {};
      if (!UUID_RE.test(String(assignment_id || ''))) {
        return jsonResponse({ error: 'Invalid assignment ID' }, 400);
      }
      const studentBatchId = (student as any).batch_id || null;
      const asnRes = await query(
        `SELECT id, batch_id, published FROM assignments WHERE id = $1`,
        [assignment_id]
      );
      const asn = asnRes.rows[0];
      if (!asn || !asn.published) {
        return jsonResponse({ error: 'Assignment not found or unavailable' }, 404);
      }
      if (asn.batch_id && asn.batch_id !== studentBatchId) {
        return jsonResponse({ error: 'This assignment is not assigned to your batch' }, 403);
      }
      const safeFileUrl = sanitizeSubmissionUrl(file_url);
      if (file_url && String(file_url).trim() && !safeFileUrl) {
        return jsonResponse({ error: 'File URL must be an https://, http://, or uploaded SSC link' }, 400);
      }
      const cleanText = String(submission_text || '').trim().slice(0, 4000);
      if (!cleanText && !safeFileUrl) {
        return jsonResponse({ error: 'Enter your answer or attach a valid link' }, 400);
      }
      const { rows } = await query(
        `INSERT INTO assignment_submissions (assignment_id, student_id, submission_text, file_url, status, submitted_at)
         VALUES ($1, $2, $3, $4, 'submitted', NOW())
         ON CONFLICT (assignment_id, student_id)
         DO UPDATE SET submission_text = EXCLUDED.submission_text,
                       file_url = EXCLUDED.file_url,
                       status = 'submitted',
                       submitted_at = NOW()
         RETURNING *`,
        [assignment_id, student.id, cleanText, safeFileUrl]
      );
      return jsonResponse({ submission: rows[0] });
    }

    if (action === 'ask-doubt') {
      const title = String(body?.title || '').trim();
      const question = String(body?.question || '').trim();
      const subject = String(body?.subject || '').trim();
      if (!title || !question) {
        return jsonResponse({ error: 'Doubt title and question are required' }, 400);
      }
      const { rows } = await query(
        `INSERT INTO doubts (student_id, batch_id, subject, title, question, status)
         VALUES ($1, $2, $3, $4, $5, 'open')
         RETURNING *`,
        [student.id, (student as any).batch_id || null, subject, title.slice(0, 140), question.slice(0, 2000)]
      );
      return jsonResponse({ doubt: rows[0] }, 201);
    }

    if (action === 'toggle-save') {
      const resourceType = body?.resource_type;
      if (!['paper', 'material', 'ebook'].includes(resourceType)) {
        return jsonResponse({ error: 'Invalid resource type' }, 400);
      }
      const res = await toggleSavedResource(student.id, resourceType, String(body?.resource_id || ''));
      return jsonResponse(res);
    }

    if (action === 'mark-notification-read') {
      if (!UUID_RE.test(String(body?.id || ''))) {
        return jsonResponse({ error: 'Invalid notification ID' }, 400);
      }
      await query(
        `UPDATE notifications SET is_read = true
         WHERE id = $1 AND recipient_type = 'student' AND recipient_id = $2`,
        [body.id, student.id]
      );
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    return handleApiError('student/portal POST', err);
  }
}
