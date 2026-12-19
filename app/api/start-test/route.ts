import { NextRequest } from 'next/server';
import {
  getTestById,
  getQuestionsForTest,
  getExistingAttempt,
  createAttempt,
  verifyStudentSession,
} from '@/lib/queries';
import { getStudentTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const { testId, studentName } = await req.json();

    if (!testId || typeof testId !== 'string') {
      return jsonResponse({ error: 'Missing test' }, 400);
    }
    if (typeof studentName !== 'string' || studentName.trim().length < 2) {
      return jsonResponse({ error: 'Please enter your full name' }, 400);
    }

    const cleanName = studentName.trim().slice(0, 120);
    const token = getStudentTokenFromReq(req);
    const student = token ? await verifyStudentSession(token).catch(() => null) : null;

    const test = await getTestById(testId);
    if (!test) {
      return jsonResponse({ error: 'Test not found, closed, or unavailable' }, 404);
    }

    const assignedBatches: string[] = Array.isArray(test.assigned_batch_ids)
      ? test.assigned_batch_ids.filter(Boolean)
      : [];
    if (assignedBatches.length > 0) {
      if (!student) {
        return jsonResponse({ error: 'This test is restricted to assigned batches. Please sign in.' }, 401);
      }
      const studentBatchId = (student as any).batch_id;
      if (!studentBatchId || !assignedBatches.includes(studentBatchId)) {
        return jsonResponse({ error: 'You are not assigned to this test batch.' }, 403);
      }
    }

    const existing = await getExistingAttempt(testId, cleanName, student?.id);
    if (existing) {
      return jsonResponse(
        { error: 'You have already attempted this test. Only one attempt is allowed per student.' },
        409
      );
    }

    const questions = await getQuestionsForTest(testId);
    if (!questions || questions.length === 0) {
      return jsonResponse({ error: 'This test has no questions yet' }, 400);
    }

    const attempt = await createAttempt(testId, cleanName, test.duration_minutes, student?.id);

    return jsonResponse({
      attempt_token: attempt.attempt_token,
      deadline_at: attempt.deadline_at,
      test: {
        id: test.id,
        title: test.title,
        subject: test.subject,
        class_label: test.class_label,
        duration_minutes: test.duration_minutes,
        total_marks: Number(test.total_marks) || questions.reduce((s: number, q: any) => s + (Number(q.marks) || 1), 0),
        passing_marks: Number(test.passing_marks) || 0,
        instructions: test.instructions,
        negative_marking_note: test.negative_marking_note || '',
        show_answer_key: test.show_answer_key || 'after_submit',
        show_leaderboard: test.show_leaderboard !== false,
      },
      questions: questions.map((q: any) => ({
        id: q.id,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        marks: Number(q.marks) || 1,
        negative_marks: Number(q.negative_marks) || 0,
        image_url: q.image_url || '',
      })),
    });
  } catch (err) {
    return handleApiError('start-test', err, 'Something went wrong. Please try again.');
  }
}
