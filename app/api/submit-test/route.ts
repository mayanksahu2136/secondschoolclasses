import { NextRequest } from 'next/server';
import {
  getAttemptByToken,
  getQuestionsWithAnswers,
  markAttemptExpired,
  saveAnswersAndFinalize,
} from '@/lib/queries';
import { handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const { attemptToken, answers } = await req.json();

    if (!attemptToken || typeof attemptToken !== 'string') {
      return jsonResponse({ error: 'Missing attempt' }, 400);
    }

    const attempt = await getAttemptByToken(attemptToken);
    if (!attempt) {
      return jsonResponse({ error: 'Attempt not found' }, 404);
    }

    if (attempt.status === 'submitted') {
      return jsonResponse({ error: 'This test has already been submitted.' }, 409);
    }

    const now = Date.now();
    const deadline = new Date(attempt.deadline_at).getTime();
    if (attempt.status === 'expired' || now > deadline + 60_000) {
      await markAttemptExpired(attempt.id).catch(() => {});
      return jsonResponse({ error: 'Your test window has expired.' }, 410);
    }

    const questions = await getQuestionsWithAnswers(attempt.test_id);
    if (!questions || questions.length === 0) {
      return jsonResponse({ error: 'Could not evaluate the test' }, 500);
    }

    const clientAnswers = Array.isArray(answers) ? answers : [];
    const chosenMap = new Map<string, number | null>();
    for (const a of clientAnswers) {
      if (a && typeof a.questionId === 'string') {
        chosenMap.set(
          a.questionId,
          typeof a.chosenOption === 'number' && a.chosenOption >= 1 && a.chosenOption <= 4
            ? a.chosenOption
            : null
        );
      }
    }

    let score = 0;
    let totalMarks = 0;
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    const answerRows: {
      question_id: string;
      chosen_option: number | null;
      is_correct: boolean;
    }[] = [];

    const resultAnswers: {
      question_id: string;
      chosen_option: number | null;
      is_correct: boolean;
      correct_option: number;
      explanation: string;
    }[] = [];

    for (const q of questions) {
      totalMarks += Number(q.marks) || 0;
      const chosen = chosenMap.get(q.id) ?? null;

      if (chosen == null) {
        unanswered += 1;
        answerRows.push({ question_id: q.id, chosen_option: null, is_correct: false });
        resultAnswers.push({
          question_id: q.id,
          chosen_option: null,
          is_correct: false,
          correct_option: q.correct_option,
          explanation: q.explanation || '',
        });
        continue;
      }

      const isCorrect = chosen === q.correct_option;
      if (isCorrect) {
        correct += 1;
        score += Number(q.marks) || 0;
      } else {
        wrong += 1;
        score -= Number(q.negative_marks) || 0;
      }

      answerRows.push({ question_id: q.id, chosen_option: chosen, is_correct: isCorrect });
      resultAnswers.push({
        question_id: q.id,
        chosen_option: chosen,
        is_correct: isCorrect,
        correct_option: q.correct_option,
        explanation: q.explanation || '',
      });
    }

    score = Math.max(0, Math.round(score * 100) / 100);
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 1000) / 10 : 0;

    const finalized = await saveAnswersAndFinalize(
      attempt.id,
      answerRows,
      score,
      totalMarks,
      correct,
      wrong,
      unanswered,
      percentage
    );

    return jsonResponse({
      attempt: finalized,
      answers: resultAnswers,
    });
  } catch (err) {
    return handleApiError('submit-test', err, 'Something went wrong while submitting.');
  }
}
