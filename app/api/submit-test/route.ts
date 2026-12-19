import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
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

    const testMetaRes = await query(
      `SELECT passing_marks, show_answer_key, show_leaderboard, is_closed FROM tests WHERE id = $1`,
      [attempt.test_id]
    );
    const testMeta = testMetaRes.rows[0] || {};
    const showKeyMode = testMeta.show_answer_key || 'after_submit';
    const answerKeyReleased =
      showKeyMode === 'after_submit' || (showKeyMode === 'after_close' && Boolean(testMeta.is_closed));
    const showLeaderboard = testMeta.show_leaderboard !== false;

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
      is_correct: boolean | null;
      correct_option: number | null;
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
          is_correct: answerKeyReleased ? false : null,
          correct_option: answerKeyReleased ? q.correct_option : null,
          explanation: answerKeyReleased ? q.explanation || '' : '',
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
        is_correct: answerKeyReleased ? isCorrect : null,
        correct_option: answerKeyReleased ? q.correct_option : null,
        explanation: answerKeyReleased ? q.explanation || '' : '',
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

    const startedMs = new Date(attempt.started_at).getTime();
    const submittedMs = new Date(finalized.submitted_at || Date.now()).getTime();
    const timeTakenSeconds = Math.max(1, Math.round((submittedMs - startedMs) / 1000));

    let rank: number | null = null;
    let totalParticipants: number | null = null;
    let leaderboard: { student_name: string; score: number; percentage: number }[] = [];

    if (showLeaderboard) {
      const lbRes = await query(
        `SELECT id, student_name, COALESCE(score, 0)::float AS score, COALESCE(percentage, 0)::float AS percentage
         FROM test_attempts
         WHERE test_id = $1 AND status = 'submitted'
         ORDER BY score DESC, submitted_at ASC
         LIMIT 50`,
        [attempt.test_id]
      );
      totalParticipants = lbRes.rows.length;
      const idx = lbRes.rows.findIndex((r: any) => r.id === attempt.id);
      rank = idx >= 0 ? idx + 1 : null;
      leaderboard = lbRes.rows.slice(0, 10).map((r: any) => ({
        student_name: r.student_name,
        score: r.score,
        percentage: r.percentage,
      }));
    }

    return jsonResponse({
      attempt: {
        ...finalized,
        time_taken_seconds: timeTakenSeconds,
        passing_marks: Number(testMeta.passing_marks) || 0,
        passed: Number(testMeta.passing_marks || 0) > 0 ? score >= Number(testMeta.passing_marks) : null,
        rank,
        total_participants: totalParticipants,
      },
      answer_key_released: answerKeyReleased,
      show_answer_key: showKeyMode,
      leaderboard,
      answers: resultAnswers,
    });
  } catch (err) {
    return handleApiError('submit-test', err, 'Something went wrong while submitting.');
  }
}
