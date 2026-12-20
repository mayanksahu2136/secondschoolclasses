import { NextRequest } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { ApiError, verifyAdminSession, writeAuditLog } from '@/lib/queries';
import { hasPermission } from '@/lib/rbac';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function OPTIONS() {
  return optionsResponse();
}

async function requireTestsAccess(req: NextRequest) {
  const token = getAdminTokenFromReq(req);
  if (!token) return null;
  const session = await verifyAdminSession(token);
  if (!session) return null;
  if (!hasPermission(session, 'tests')) return 'forbidden' as const;
  return session;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireTestsAccess(req);
    if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
    if (auth === 'forbidden') return jsonResponse({ error: 'Permission denied' }, 403);

    const section = req.nextUrl.searchParams.get('section') || 'list';

    if (section === 'list') {
      const [testsRes, seriesRes, batchesRes] = await Promise.all([
        query(
          `SELECT t.*,
                  COALESCE(s.title, '') AS series_title,
                  (SELECT count(*)::int FROM questions q WHERE q.test_id = t.id) AS question_count,
                  (SELECT COALESCE(SUM(q.marks), 0)::float FROM questions q WHERE q.test_id = t.id) AS computed_marks,
                  (SELECT count(*)::int FROM test_attempts a WHERE a.test_id = t.id AND a.status = 'submitted') AS attempt_count,
                  (SELECT ROUND(AVG(COALESCE(a.percentage, 0))::numeric, 1)::float FROM test_attempts a WHERE a.test_id = t.id AND a.status = 'submitted') AS avg_percentage
           FROM tests t
           LEFT JOIN test_series s ON t.series_id = s.id
           ORDER BY t.sort_order ASC, t.created_at DESC`
        ),
        query(`SELECT * FROM test_series ORDER BY created_at DESC`),
        query(`SELECT id, name, class_label, mode FROM batches WHERE status IN ('active','upcoming') ORDER BY name ASC`),
      ]);
      return jsonResponse({
        tests: testsRes.rows,
        series: seriesRes.rows,
        batches: batchesRes.rows,
      });
    }

    if (section === 'bank') {
      const excludeTestId = req.nextUrl.searchParams.get('excludeTestId') || '';
      const search = (req.nextUrl.searchParams.get('search') || '').trim();
      const params: unknown[] = [];
      const where: string[] = [];
      if (UUID_RE.test(excludeTestId)) {
        params.push(excludeTestId);
        where.push(`q.test_id <> $${params.length}`);
      }
      if (search) {
        params.push(`%${search}%`);
        where.push(`(q.question_text ILIKE $${params.length} OR q.subject ILIKE $${params.length} OR q.topic ILIKE $${params.length} OR t.title ILIKE $${params.length})`);
      }
      const { rows } = await query(
        `SELECT q.*, t.title AS source_test_title, t.subject AS source_subject
         FROM questions q
         LEFT JOIN tests t ON q.test_id = t.id
         ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
         ORDER BY q.created_at DESC
         LIMIT 100`,
        params
      );
      return jsonResponse({ questions: rows });
    }

    if (section === 'results') {
      const testId = req.nextUrl.searchParams.get('testId') || '';
      if (!UUID_RE.test(testId)) return jsonResponse({ error: 'Invalid testId' }, 400);
      const { rows } = await query(
        `SELECT id, student_name, status, started_at, submitted_at,
                COALESCE(score, 0)::float AS score,
                COALESCE(total_marks, 0)::float AS total_marks,
                COALESCE(percentage, 0)::float AS percentage,
                COALESCE(correct_count, 0)::int AS correct_count,
                COALESCE(wrong_count, 0)::int AS wrong_count,
                COALESCE(unanswered_count, 0)::int AS unanswered_count
         FROM test_attempts
         WHERE test_id = $1
         ORDER BY score DESC NULLS LAST, submitted_at ASC NULLS LAST`,
        [testId]
      );
      return jsonResponse({ attempts: rows });
    }

    return jsonResponse({ error: 'Unknown section' }, 400);
  } catch (err) {
    return handleApiError('tests-manage GET', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireTestsAccess(req);
    if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
    if (auth === 'forbidden') return jsonResponse({ error: 'Permission denied' }, 403);

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === 'duplicate-test') {
      const testId = String(body?.testId || '');
      if (!UUID_RE.test(testId)) return jsonResponse({ error: 'Invalid testId' }, 400);
      const duplicated = await withTransaction(async (client) => {
        const srcRes = await client.query(`SELECT * FROM tests WHERE id = $1`, [testId]);
        const src = srcRes.rows[0];
        if (!src) return null;
        const insRes = await client.query(
          `INSERT INTO tests (
             series_id, title, description, class_label, subject, duration_minutes,
             total_marks, passing_marks, sort_order, instructions, published,
             assigned_batch_ids, show_answer_key, show_leaderboard, is_closed, negative_marking_note
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,false,$11,$12,$13,false,$14)
           RETURNING *`,
          [
            src.series_id,
            `${src.title} (Copy)`,
            src.description,
            src.class_label,
            src.subject,
            src.duration_minutes,
            src.total_marks,
            src.passing_marks,
            src.sort_order + 1,
            src.instructions,
            src.assigned_batch_ids || [],
            src.show_answer_key || 'after_submit',
            src.show_leaderboard !== false,
            src.negative_marking_note || '',
          ]
        );
        const copy = insRes.rows[0];
        await client.query(
          `INSERT INTO questions (
             test_id, question_text, option_a, option_b, option_c, option_d,
             correct_option, marks, negative_marks, explanation, image_url, subject, topic, sort_order
           )
           SELECT $1, question_text, option_a, option_b, option_c, option_d,
                  correct_option, marks, negative_marks, explanation, COALESCE(image_url,''), COALESCE(subject,''), COALESCE(topic,''), sort_order
           FROM questions WHERE test_id = $2 ORDER BY sort_order ASC, created_at ASC`,
          [copy.id, testId]
        );
        return copy;
      });
      if (!duplicated) return jsonResponse({ error: 'Test not found' }, 404);
      await writeAuditLog({
        admin_id: auth.admin_id,
        admin_email: auth.email,
        action: 'duplicate',
        table_name: 'tests',
        record_id: duplicated.id,
        details: { source_test_id: testId },
      }).catch(() => {});
      return jsonResponse({ test: duplicated }, 201);
    }

    if (action === 'toggle-close') {
      const testId = String(body?.testId || '');
      if (!UUID_RE.test(testId)) return jsonResponse({ error: 'Invalid testId' }, 400);
      const isClosed = Boolean(body?.is_closed);
      const { rows } = await query(
        `UPDATE tests SET is_closed = $1 WHERE id = $2 RETURNING id, is_closed`,
        [isClosed, testId]
      );
      if (!rows[0]) return jsonResponse({ error: 'Test not found' }, 404);
      await writeAuditLog({
        admin_id: auth.admin_id,
        admin_email: auth.email,
        action: 'update',
        table_name: 'tests',
        record_id: testId,
        details: { is_closed: isClosed },
      }).catch(() => {});
      return jsonResponse({ test: rows[0] });
    }

    if (action === 'bulk-import-questions') {
      const testId = String(body?.testId || '');
      const items = Array.isArray(body?.questions) ? body.questions : [];
      if (!UUID_RE.test(testId) || items.length === 0) {
        return jsonResponse({ error: 'Valid testId and non-empty questions[] required' }, 400);
      }
      if (items.length > 200) {
        return jsonResponse({ error: 'Maximum 200 questions per import batch' }, 400);
      }
      const inserted = await withTransaction(async (client) => {
        const existsRes = await client.query(`SELECT id FROM tests WHERE id = $1`, [testId]);
        if (!existsRes.rows[0]) throw new ApiError(404, 'Test not found');
        const maxRes = await client.query(
          `SELECT COALESCE(MAX(sort_order), 0)::int AS m FROM questions WHERE test_id = $1`,
          [testId]
        );
        let nextOrder = Number(maxRes.rows[0]?.m || 0) + 1;
        const created: any[] = [];
        for (const item of items) {
          const text = String(item?.question_text || '').trim();
          const a = String(item?.option_a || '').trim();
          const b = String(item?.option_b || '').trim();
          const c = String(item?.option_c || '').trim();
          const d = String(item?.option_d || '').trim();
          const corr = Number(item?.correct_option);
          if (!text || !a || !b || !c || !d || ![1, 2, 3, 4].includes(corr)) {
            throw new ApiError(400, `Invalid question row: "${text.slice(0, 40) || 'empty'}" — all 4 options and correct_option (1-4) are required.`);
          }
          const marks = Math.max(0.25, Number(item?.marks) || 1);
          const neg = Math.max(0, Number(item?.negative_marks) || 0);
          const { rows } = await client.query(
            `INSERT INTO questions (
               test_id, question_text, option_a, option_b, option_c, option_d,
               correct_option, marks, negative_marks, explanation, image_url, subject, topic, sort_order
             ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
             RETURNING *`,
            [
              testId,
              text,
              a,
              b,
              c,
              d,
              corr,
              marks,
              neg,
              String(item?.explanation || '').trim(),
              String(item?.image_url || '').trim(),
              String(item?.subject || '').trim(),
              String(item?.topic || '').trim(),
              nextOrder++,
            ]
          );
          created.push(rows[0]);
        }
        await client.query(
          `UPDATE tests SET total_marks = (SELECT COALESCE(SUM(marks), 0) FROM questions WHERE test_id = $1) WHERE id = $1`,
          [testId]
        );
        return created;
      });
      await writeAuditLog({
        admin_id: auth.admin_id,
        admin_email: auth.email,
        action: 'bulk-import',
        table_name: 'questions',
        record_id: testId,
        details: { count: inserted.length },
      }).catch(() => {});
      return jsonResponse({ inserted: inserted.length, questions: inserted }, 201);
    }

    if (action === 'copy-from-bank') {
      const testId = String(body?.testId || '');
      const questionIds: string[] = Array.isArray(body?.questionIds)
        ? body.questionIds.filter((x: unknown) => typeof x === 'string' && UUID_RE.test(x))
        : [];
      if (!UUID_RE.test(testId) || questionIds.length === 0) {
        return jsonResponse({ error: 'Valid testId and questionIds[] required' }, 400);
      }
      const count = await withTransaction(async (client) => {
        const existsRes = await client.query(`SELECT id FROM tests WHERE id = $1`, [testId]);
        if (!existsRes.rows[0]) throw new ApiError(404, 'Test not found');
        const maxRes = await client.query(
          `SELECT COALESCE(MAX(sort_order), 0)::int AS m FROM questions WHERE test_id = $1`,
          [testId]
        );
        let order = Number(maxRes.rows[0]?.m || 0) + 1;
        let copiedCount = 0;
        for (const qid of questionIds) {
          const ins = await client.query(
            `INSERT INTO questions (
               test_id, question_text, option_a, option_b, option_c, option_d,
               correct_option, marks, negative_marks, explanation, image_url, subject, topic, sort_order
             )
             SELECT $1, question_text, option_a, option_b, option_c, option_d,
                    correct_option, marks, negative_marks, explanation, COALESCE(image_url,''), COALESCE(subject,''), COALESCE(topic,''), $2
             FROM questions WHERE id = $3`,
            [testId, order++, qid]
          );
          copiedCount += ins.rowCount || 0;
        }
        await client.query(
          `UPDATE tests SET total_marks = (SELECT COALESCE(SUM(marks), 0) FROM questions WHERE test_id = $1) WHERE id = $1`,
          [testId]
        );
        return copiedCount;
      });
      await writeAuditLog({
        admin_id: auth.admin_id,
        admin_email: auth.email,
        action: 'copy-from-bank',
        table_name: 'questions',
        record_id: testId,
        details: { copied: count },
      }).catch(() => {});
      return jsonResponse({ copied: count });
    }

    if (action === 'reorder-questions') {
      const testId = String(body?.testId || '');
      const orderedIds: string[] = Array.isArray(body?.orderedIds) ? body.orderedIds : [];
      if (!UUID_RE.test(testId) || orderedIds.length === 0) {
        return jsonResponse({ error: 'Invalid reorder payload' }, 400);
      }
      await withTransaction(async (client) => {
        const existsRes = await client.query(`SELECT id FROM tests WHERE id = $1`, [testId]);
        if (!existsRes.rows[0]) throw new ApiError(404, 'Test not found');
        for (let i = 0; i < orderedIds.length; i++) {
          if (UUID_RE.test(orderedIds[i])) {
            await client.query(
              `UPDATE questions SET sort_order = $1 WHERE id = $2 AND test_id = $3`,
              [i + 1, orderedIds[i], testId]
            );
          }
        }
      });
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    return handleApiError('tests-manage POST', err);
  }
}
