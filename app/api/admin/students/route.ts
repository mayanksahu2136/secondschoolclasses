import { NextRequest } from 'next/server';
import {
  adminCreateStudent,
  adminDeleteStudent,
  adminGetStudentDetails,
  adminListStudents,
  adminRemoveStudentEnrollment,
  adminResetStudentPassword,
  adminSetStudentEnrollment,
  adminUpdateStudent,
  verifyAdminSession,
  writeAuditLog,
} from '@/lib/queries';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return optionsResponse();
}

async function requireAdmin(req: NextRequest) {
  const token = getAdminTokenFromReq(req);
  if (!token) return null;
  return verifyAdminSession(token);
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const { searchParams } = req.nextUrl;
    const id = searchParams.get('id');
    if (id) {
      const detail = await adminGetStudentDetails(id);
      return jsonResponse(detail);
    }

    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || 'all';
    const students = await adminListStudents({ search, status });
    return jsonResponse({ students });
  } catch (err) {
    return handleApiError('admin/students GET', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const body = await req.json().catch(() => ({}));
    if (body?.action === 'enroll') {
      const enrollment = await adminSetStudentEnrollment(
        body.student_id,
        body.course_id,
        body.status || 'active',
        body.notes || ''
      );
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'insert',
        table_name: 'student_enrollments',
        record_id: enrollment?.id || null,
        details: { student_id: body.student_id, course_id: body.course_id },
      }).catch(() => {});
      return jsonResponse({ enrollment });
    }

    if (!body?.email || !body?.full_name || !body?.password || String(body.password).length < 6) {
      return jsonResponse({ error: 'Full name, email and password (min 6 chars) are required' }, 400);
    }
    const student = await adminCreateStudent(body);
    await writeAuditLog({
      admin_id: session.admin_id,
      admin_email: session.email,
      action: 'insert',
      table_name: 'students',
      record_id: student.id,
      details: { email: student.email },
    }).catch(() => {});
    return jsonResponse({ student }, 201);
  } catch (err) {
    return handleApiError('admin/students POST', err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAdmin(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const body = await req.json().catch(() => ({}));
    const { id, action, newPassword, ...fields } = body ?? {};
    if (!id || typeof id !== 'string') {
      return jsonResponse({ error: 'Missing student id' }, 400);
    }

    if (action === 'reset-password') {
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        return jsonResponse({ error: 'New password must be at least 6 characters' }, 400);
      }
      await adminResetStudentPassword(id, newPassword);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'update',
        table_name: 'students',
        record_id: id,
        details: { action: 'reset-password' },
      }).catch(() => {});
      return jsonResponse({ ok: true });
    }

    const student = await adminUpdateStudent(id, fields);
    await writeAuditLog({
      admin_id: session.admin_id,
      admin_email: session.email,
      action: 'update',
      table_name: 'students',
      record_id: id,
      details: { fields: Object.keys(fields) },
    }).catch(() => {});
    return jsonResponse({ student });
  } catch (err) {
    return handleApiError('admin/students PATCH', err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireAdmin(req);
    if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

    const enrollmentId = req.nextUrl.searchParams.get('enrollmentId');
    if (enrollmentId) {
      await adminRemoveStudentEnrollment(enrollmentId);
      await writeAuditLog({
        admin_id: session.admin_id,
        admin_email: session.email,
        action: 'delete',
        table_name: 'student_enrollments',
        record_id: enrollmentId,
        details: {},
      }).catch(() => {});
      return jsonResponse({ ok: true });
    }

    const id = req.nextUrl.searchParams.get('id');
    if (!id) return jsonResponse({ error: 'Missing student id' }, 400);

    const deleted = await adminDeleteStudent(id);
    await writeAuditLog({
      admin_id: session.admin_id,
      admin_email: session.email,
      action: 'delete',
      table_name: 'students',
      record_id: id,
      details: { email: deleted.email },
    }).catch(() => {});
    return jsonResponse({ ok: true });
  } catch (err) {
    return handleApiError('admin/students DELETE', err);
  }
}
