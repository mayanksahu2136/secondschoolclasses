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
      return jsonResponse({ error: 'Test not found or unavailable' }, 404);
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
        duration_minutes: test.duration_minutes,
        instructions: test.instructions,
      },
      questions: questions.map((q: any) => ({
        id: q.id,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        marks: Number(q.marks) || 1,
      })),
    });
  } catch (err) {
    return handleApiError('start-test', err, 'Something went wrong. Please try again.');
  }
}
