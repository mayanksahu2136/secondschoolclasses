import { NextRequest } from 'next/server';
import { getStudentAttempts, getStudentEnrollments, verifyStudentSession } from '@/lib/queries';
import { getStudentTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const token = getStudentTokenFromReq(req);
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);

    const student = await verifyStudentSession(token);
    if (!student) return jsonResponse({ error: 'Session expired' }, 401);

    const [attempts, enrollments] = await Promise.all([
      getStudentAttempts(student.id, student.full_name),
      getStudentEnrollments(student.id),
    ]);

    return jsonResponse({ student, attempts, enrollments });
  } catch (err) {
    return handleApiError('student/attempts', err);
  }
}
