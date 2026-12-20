import crypto from 'node:crypto';
import { query, withTransaction } from '@/lib/db';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DUMMY_SCRYPT = `scrypt$deadbeef$${'0'.repeat(128)}`;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const parts = (stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const expected = Buffer.from(parts[2], 'hex');
    const actual = crypto.scryptSync(password, parts[1], expected.length, { N: 16384, r: 8, p: 1 });
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function generateSessionToken(): string {
  return crypto.randomUUID() + crypto.randomUUID().replaceAll('-', '');
}

/* ---------- Health ---------- */

export async function checkDatabaseHealth(): Promise<boolean> {
  const { rows } = await query('SELECT 1 AS ok');
  return rows[0]?.ok === 1;
}

/* ---------- Content reads (public) ---------- */

export async function getWebsiteSettings(): Promise<Record<string, string>> {
  const { rows } = await query('SELECT key, value FROM website_settings');
  const map: Record<string, string> = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export async function getPublishedCourses() {
  const { rows } = await query(
    `SELECT * FROM courses WHERE published = true ORDER BY sort_order ASC, created_at ASC`
  );
  return rows;
}

export async function getCourseBySlug(slug: string) {
  const { rows } = await query(
    `SELECT * FROM courses WHERE slug = $1 AND published = true`,
    [slug]
  );
  return rows[0] || null;
}

export async function getPublishedFaculty() {
  const { rows } = await query(
    `SELECT * FROM faculty WHERE published = true ORDER BY sort_order ASC, created_at ASC`
  );
  return rows;
}

export async function getPublishedTestimonials() {
  const { rows } = await query(
    `SELECT * FROM testimonials WHERE published = true ORDER BY sort_order ASC, created_at ASC`
  );
  return rows;
}

export async function getPublishedAchievements() {
  const { rows } = await query(
    `SELECT * FROM achievements WHERE published = true ORDER BY sort_order ASC, created_at ASC`
  );
  return rows;
}

export async function getPublishedFaqs() {
  const { rows } = await query(
    `SELECT * FROM faqs WHERE published = true ORDER BY sort_order ASC, created_at ASC`
  );
  return rows;
}

export async function getPublishedTestSeries() {
  const { rows } = await query(
    `SELECT * FROM test_series WHERE published = true ORDER BY created_at DESC`
  );
  return rows;
}

export async function getPublishedTests() {
  const { rows } = await query(
    `SELECT t.*,
            s.title AS series_title,
            s.slug AS series_slug,
            (SELECT count(*)::int FROM questions q WHERE q.test_id = t.id) AS question_count
     FROM tests t
     LEFT JOIN test_series s ON t.series_id = s.id
     WHERE t.published = true
       AND (t.series_id IS NULL OR s.published = true)
       AND (t.available_from IS NULL OR t.available_from <= NOW())
       AND (t.available_until IS NULL OR t.available_until >= NOW())
     ORDER BY s.title ASC NULLS LAST, t.sort_order ASC, t.created_at DESC`
  );
  return rows;
}

export async function getPublishedStudyMaterials() {
  const { rows } = await query(
    `SELECT * FROM study_materials WHERE published = true ORDER BY created_at DESC`
  );
  return rows;
}

export async function getPublishedEbooks() {
  const { rows } = await query(
    `SELECT * FROM ebooks WHERE published = true ORDER BY created_at DESC`
  );
  return rows;
}

export async function getPublishedQuestionPapers() {
  const { rows } = await query(
    `SELECT * FROM question_papers WHERE published = true ORDER BY exam_year DESC NULLS LAST, created_at DESC`
  );
  return rows;
}

export async function getPublishedAnnouncements(limit = 5) {
  const { rows } = await query(
    `SELECT * FROM announcements WHERE published = true ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

/* ---------- Test engine ---------- */

export async function getTestById(testId: string) {
  if (!UUID_RE.test(testId)) return null;
  const { rows } = await query(
    `SELECT t.*, s.title AS series_title
     FROM tests t
     LEFT JOIN test_series s ON t.series_id = s.id
     WHERE t.id = $1
       AND t.published = true
       AND COALESCE(t.is_closed, false) = false
       AND (t.series_id IS NULL OR s.published = true)
       AND (t.available_from IS NULL OR t.available_from <= NOW())
       AND (t.available_until IS NULL OR t.available_until >= NOW())`,
    [testId]
  );
  return rows[0] || null;
}

export async function getQuestionsForTest(testId: string) {
  if (!UUID_RE.test(testId)) return [];
  const { rows } = await query(
    `SELECT id, question_text, option_a, option_b, option_c, option_d, marks, negative_marks, image_url
     FROM questions
     WHERE test_id = $1
     ORDER BY sort_order ASC, created_at ASC`,
    [testId]
  );
  return rows;
}

export async function getQuestionsWithAnswers(testId: string) {
  const { rows } = await query(
    `SELECT id, question_text, option_a, option_b, option_c, option_d, correct_option, marks, negative_marks, explanation, image_url
     FROM questions
     WHERE test_id = $1
     ORDER BY sort_order ASC, created_at ASC`,
    [testId]
  );
  return rows;
}

export async function getExistingAttempt(testId: string, studentName: string, studentUserId?: string | null) {
  if (studentUserId && UUID_RE.test(studentUserId)) {
    const { rows } = await query(
      `SELECT id, status FROM test_attempts
       WHERE test_id = $1
         AND status <> 'expired'
         AND (student_user_id = $3 OR (student_user_id IS NULL AND lower(student_name) = lower($2)))
       LIMIT 1`,
      [testId, studentName, studentUserId]
    );
    return rows[0] || null;
  }
  const { rows } = await query(
    `SELECT id, status FROM test_attempts
     WHERE test_id = $1 AND lower(student_name) = lower($2) AND status <> 'expired'
     LIMIT 1`,
    [testId, studentName]
  );
  return rows[0] || null;
}

export async function createAttempt(
  testId: string,
  studentName: string,
  durationMinutes: number,
  studentUserId?: string | null
) {
  const deadline = new Date(Date.now() + durationMinutes * 60 * 1000);
  try {
    const { rows } = await query(
      `INSERT INTO test_attempts (test_id, student_name, student_user_id, deadline_at, status)
       VALUES ($1, $2, $3, $4, 'in_progress')
       RETURNING attempt_token, deadline_at`,
      [testId, studentName, studentUserId || null, deadline.toISOString()]
    );
    return rows[0];
  } catch (err: any) {
    if (err?.code === '23505') {
      throw new ApiError(409, 'You have already attempted this test. Only one attempt is allowed per student.');
    }
    throw err;
  }
}

export async function getAttemptByToken(attemptToken: string) {
  if (!UUID_RE.test(attemptToken)) return null;
  const { rows } = await query(
    `SELECT id, test_id, status, deadline_at, started_at
     FROM test_attempts
     WHERE attempt_token = $1`,
    [attemptToken]
  );
  return rows[0] || null;
}

export async function markAttemptExpired(attemptId: string) {
  await query(`UPDATE test_attempts SET status = 'expired' WHERE id = $1 AND status = 'in_progress'`, [
    attemptId,
  ]);
}

export async function saveAnswersAndFinalize(
  attemptId: string,
  answers: { question_id: string; chosen_option: number | null; is_correct: boolean }[],
  score: number,
  totalMarks: number,
  correct: number,
  wrong: number,
  unanswered: number,
  percentage: number
) {
  return withTransaction(async (client) => {
    await client.query('DELETE FROM test_answers WHERE attempt_id = $1', [attemptId]);

    for (const ans of answers) {
      await client.query(
        `INSERT INTO test_answers (attempt_id, question_id, chosen_option, is_correct)
         VALUES ($1, $2, $3, $4)`,
        [attemptId, ans.question_id, ans.chosen_option, ans.is_correct]
      );
    }

    const { rows } = await client.query(
      `UPDATE test_attempts
       SET status = 'submitted', submitted_at = NOW(), score = $1, total_marks = $2,
           correct_count = $3, wrong_count = $4, unanswered_count = $5, percentage = $6
       WHERE id = $7
       RETURNING id, score, total_marks, correct_count, wrong_count, unanswered_count, percentage, submitted_at`,
      [score, totalMarks, correct, wrong, unanswered, percentage, attemptId]
    );

    return rows[0];
  });
}

/* ---------- Admin: table schemas & hardened generic CRUD ---------- */

type TableMeta = {
  pk: string;
  defaultOrder: string;
  columns: Set<string>;
  intColumns: Set<string>;
  numColumns: Set<string>;
  nullableUuidColumns: Set<string>;
  nullableTimestampColumns: Set<string>;
  arrayColumns: Set<string>;
  readOnly?: boolean;
};

const TABLE_META: Record<string, TableMeta> = {
  courses: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set([
      'id', 'title', 'slug', 'description', 'category', 'grades', 'subjects', 'mode',
      'duration', 'syllabus', 'faculty_info', 'image_url', 'methodology', 'timetable',
      'fee', 'published', 'sort_order', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(['sort_order']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(['subjects']),
  },
  subjects: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set(['id', 'course_id', 'name', 'created_at']),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(['course_id']),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  faculty: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set([
      'id', 'name', 'designation', 'subject', 'qualification', 'experience', 'bio',
      'photo_url', 'published', 'sort_order', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(['sort_order']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  question_papers: {
    pk: 'id',
    defaultOrder: 'exam_year',
    columns: new Set([
      'id', 'title', 'class_label', 'subject', 'board', 'exam_year',
      'paper_type', 'category', 'description', 'pdf_url', 'download_allowed',
      'published', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(['exam_year']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  study_materials: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'title', 'description', 'class_label', 'subject', 'chapter',
      'category', 'resource_type', 'pdf_url', 'download_allowed', 'published',
      'created_at', 'updated_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  ebooks: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'title', 'author', 'description', 'subject', 'category',
      'cover_url', 'pdf_url', 'preview_allowed', 'download_allowed', 'published',
      'created_at', 'updated_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  testimonials: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set([
      'id', 'student_name', 'class_label', 'quote', 'photo_url',
      'role', 'rating', 'published', 'sort_order', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(['sort_order', 'rating']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  achievements: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set([
      'id', 'student_name', 'exam_name', 'class_label', 'session_label',
      'details', 'highlights', 'photo_url', 'score_label', 'is_topper',
      'published', 'sort_order', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(['sort_order']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(['highlights']),
  },
  announcements: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'title', 'body', 'audience', 'is_pinned', 'published',
      'created_at', 'updated_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  hero_slides: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set([
      'id', 'title', 'subtitle', 'badge_text',
      'cta_primary_label', 'cta_primary_href',
      'cta_secondary_label', 'cta_secondary_href',
      'image_url', 'sort_order', 'is_active',
      'created_at', 'updated_at',
    ]),
    intColumns: new Set(['sort_order']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  batches: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'course_id', 'name', 'code', 'class_label', 'mode',
      'start_date', 'schedule_text', 'capacity', 'teacher_id',
      'is_upcoming', 'status', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(['capacity']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(['course_id', 'teacher_id']),
    nullableTimestampColumns: new Set(['start_date']),
    arrayColumns: new Set(),
  },
  timetable_entries: {
    pk: 'id',
    defaultOrder: 'day_of_week',
    columns: new Set([
      'id', 'batch_id', 'subject', 'teacher_id', 'day_of_week',
      'start_time', 'end_time', 'room_or_link', 'mode', 'created_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(['teacher_id']),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  assignments: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'batch_id', 'subject', 'title', 'description',
      'attachment_url', 'due_date', 'max_marks', 'created_by',
      'published', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(['max_marks']),
    nullableUuidColumns: new Set(['batch_id', 'created_by']),
    nullableTimestampColumns: new Set(['due_date']),
    arrayColumns: new Set(),
  },
  faqs: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set(['id', 'question', 'answer', 'sort_order', 'published', 'created_at', 'updated_at']),
    intColumns: new Set(['sort_order']),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  website_settings: {
    pk: 'key',
    defaultOrder: 'key',
    columns: new Set(['key', 'value', 'updated_at']),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  enquiries: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'student_name', 'parent_name', 'mobile', 'email', 'class_interested',
      'subject', 'preferred_mode', 'message', 'status', 'internal_notes',
      'source_page', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  test_series: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'title', 'slug', 'description', 'class_label', 'exam_name',
      'published', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  tests: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set([
      'id', 'series_id', 'title', 'description', 'class_label', 'subject',
      'duration_minutes', 'total_marks', 'passing_marks', 'sort_order',
      'available_from', 'available_until', 'instructions', 'published',
      'assigned_batch_ids', 'show_answer_key', 'show_leaderboard', 'is_closed',
      'negative_marking_note', 'created_at', 'updated_at',
    ]),
    intColumns: new Set(['duration_minutes', 'sort_order']),
    numColumns: new Set(['total_marks', 'passing_marks']),
    nullableUuidColumns: new Set(['series_id']),
    nullableTimestampColumns: new Set(['available_from', 'available_until']),
    arrayColumns: new Set(['assigned_batch_ids']),
  },
  questions: {
    pk: 'id',
    defaultOrder: 'sort_order',
    columns: new Set([
      'id', 'test_id', 'question_text', 'option_a', 'option_b', 'option_c',
      'option_d', 'correct_option', 'marks', 'negative_marks', 'explanation',
      'image_url', 'subject', 'topic', 'sort_order', 'created_at',
    ]),
    intColumns: new Set(['correct_option', 'sort_order']),
    numColumns: new Set(['marks', 'negative_marks']),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
  },
  audit_logs: {
    pk: 'id',
    defaultOrder: 'created_at',
    columns: new Set([
      'id', 'admin_id', 'admin_email', 'action', 'table_name',
      'record_id', 'details', 'created_at',
    ]),
    intColumns: new Set(),
    numColumns: new Set(),
    nullableUuidColumns: new Set(),
    nullableTimestampColumns: new Set(),
    arrayColumns: new Set(),
    readOnly: true,
  },
};

function getTableMeta(table: string): TableMeta {
  const meta = TABLE_META[table];
  if (!meta) throw new ApiError(400, `Unknown table: ${table}`);
  return meta;
}

function sanitizeSelectColumns(meta: TableMeta, columns?: string): string {
  if (!columns || columns === '*') return '*';
  const list = columns
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  if (list.length === 0) return '*';
  for (const col of list) {
    if (!meta.columns.has(col)) {
      throw new ApiError(400, `Invalid column: ${col}`);
    }
  }
  return list.join(', ');
}

function sanitizeRecord(meta: TableMeta, raw: Record<string, unknown>, isInsert: boolean) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ApiError(400, 'Invalid record payload');
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!meta.columns.has(key)) continue;
    if (key === 'created_at' || key === 'updated_at') continue;
    if (isInsert && key === 'id' && (!val || val === '')) continue;
    if (!isInsert && key === meta.pk) continue;

    if (meta.intColumns.has(key)) {
      if (val === '' || val === null || val === undefined || Number.isNaN(Number(val))) {
        clean[key] = key === 'sort_order' ? 0 : null;
      } else {
        clean[key] = Math.trunc(Number(val));
      }
      continue;
    }

    if (meta.numColumns.has(key)) {
      if (val === '' || val === null || val === undefined || Number.isNaN(Number(val))) {
        clean[key] = 0;
      } else {
        clean[key] = Number(val);
      }
      continue;
    }

    if (meta.nullableUuidColumns.has(key)) {
      clean[key] = typeof val === 'string' && UUID_RE.test(val.trim()) ? val.trim() : null;
      continue;
    }

    if (meta.nullableTimestampColumns.has(key)) {
      clean[key] = typeof val === 'string' && val.trim() ? val.trim() : null;
      continue;
    }

    if (meta.arrayColumns.has(key)) {
      if (Array.isArray(val)) {
        clean[key] = val.map((item) => String(item).trim()).filter(Boolean);
      } else if (typeof val === 'string') {
        clean[key] = val.split(',').map((s) => s.trim()).filter(Boolean);
      } else {
        clean[key] = [];
      }
      continue;
    }

    if (
      typeof val === 'string' &&
      val.trim() === '' &&
      (key.endsWith('_url') || key === 'fee' || key === 'parent_name' || key === 'email' || key === 'subject' || key === 'message')
    ) {
      clean[key] = key === 'pdf_url' ? '' : null;
      continue;
    }

    clean[key] = val;
  }
  return clean;
}

export async function adminSelect(
  table: string,
  filters?: Record<string, unknown>,
  options?: { columns?: string; orderBy?: string; ascending?: boolean; limit?: number; offset?: number }
) {
  const meta = getTableMeta(table);
  const columns = sanitizeSelectColumns(meta, options?.columns);
  const requestedOrder = options?.orderBy || meta.defaultOrder;
  const orderBy = meta.columns.has(requestedOrder) ? requestedOrder : meta.defaultOrder;
  const ascending = options?.ascending ?? false;
  const limit = Math.min(Math.max(Number(options?.limit) || 1000, 1), 5000);
  const offset = Math.max(Number(options?.offset) || 0, 0);

  let sql = `SELECT ${columns} FROM ${table}`;
  const params: unknown[] = [];

  if (filters && typeof filters === 'object') {
    const conditions: string[] = [];
    for (const [col, val] of Object.entries(filters)) {
      if (!meta.columns.has(col)) {
        throw new ApiError(400, `Invalid filter column: ${col}`);
      }
      if (val === null) {
        conditions.push(`${col} IS NULL`);
      } else {
        params.push(val);
        conditions.push(`${col} = $${params.length}`);
      }
    }
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
  }

  sql += ` ORDER BY ${orderBy} ${ascending ? 'ASC' : 'DESC'} NULLS LAST LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
  params.push(limit, offset);

  const { rows } = await query(sql, params);
  return rows;
}

export async function adminInsert(table: string, rawRecord: Record<string, unknown>) {
  const meta = getTableMeta(table);
  if (meta.readOnly) throw new ApiError(403, `${table} is read-only`);
  const record = sanitizeRecord(meta, rawRecord, true);
  const keys = Object.keys(record);
  if (keys.length === 0) throw new ApiError(400, 'No valid fields provided');

  if (table === 'website_settings') {
    const settingKey = String(record.key || '').trim();
    if (!settingKey) throw new ApiError(400, 'Setting key is required');
    const settingValue = String(record.value ?? '');
    const { rows } = await query(
      `INSERT INTO website_settings (key, value)
       VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
       RETURNING *`,
      [settingKey, settingValue]
    );
    return rows;
  }

  const values = Object.values(record);
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
  const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders}) RETURNING *`;
  const { rows } = await query(sql, values);
  return rows;
}

export async function adminUpdate(table: string, id: string, rawRecord: Record<string, unknown>) {
  const meta = getTableMeta(table);
  if (meta.readOnly) throw new ApiError(403, `${table} is read-only`);

  if (table === 'website_settings') {
    const settingKey = String(rawRecord?.key || id || '').trim();
    if (!settingKey) throw new ApiError(400, 'Missing setting key');
    const settingValue = String(rawRecord?.value ?? '');
    const { rows } = await query(
      `INSERT INTO website_settings (key, value)
       VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
       RETURNING *`,
      [settingKey, settingValue]
    );
    return rows;
  }

  if (meta.pk === 'id' && !UUID_RE.test(id)) {
    throw new ApiError(400, 'Invalid record id');
  }

  const record = sanitizeRecord(meta, rawRecord, false);
  const keys = Object.keys(record);
  if (keys.length === 0) throw new ApiError(400, 'No valid fields to update');

  const values = Object.values(record);
  const sets = keys.map((k, i) => `${k} = $${i + 1}`);
  const params = [...values, id];

  const sql = `UPDATE ${table} SET ${sets.join(', ')} WHERE ${meta.pk} = $${params.length} RETURNING *`;
  const { rows } = await query(sql, params);
  return rows;
}

export async function adminUpsertSettings(entries: Record<string, string>) {
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
    throw new ApiError(400, 'Invalid settings payload');
  }
  return withTransaction(async (client) => {
    const updated: { key: string; value: string }[] = [];
    for (const [key, val] of Object.entries(entries)) {
      const cleanKey = key.trim();
      if (!cleanKey) continue;
      const { rows } = await client.query(
        `INSERT INTO website_settings (key, value)
         VALUES ($1, $2)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
         RETURNING key, value`,
        [cleanKey, String(val ?? '')]
      );
      if (rows[0]) updated.push(rows[0]);
    }
    return updated;
  });
}

export async function adminDelete(table: string, id: string) {
  const meta = getTableMeta(table);
  if (meta.readOnly) throw new ApiError(403, `${table} is read-only`);
  if (meta.pk === 'id' && !UUID_RE.test(id)) {
    throw new ApiError(400, 'Invalid record id');
  }
  const { rows } = await query(`DELETE FROM ${table} WHERE ${meta.pk} = $1 RETURNING *`, [id]);
  return rows;
}

/* ---------- Admin: auth ---------- */

export async function verifyAdminSession(token: string) {
  const { rows } = await query(
    `SELECT s.id, s.admin_id, s.expires_at, c.email,
            COALESCE(c.full_name, 'Administrator') AS full_name,
            COALESCE(c.role, 'superadmin') AS role,
            COALESCE(c.permissions, '{}') AS permissions,
            COALESCE(c.is_active, true) AS is_active
     FROM admin_sessions s
     JOIN admin_credentials c ON s.admin_id = c.id
     WHERE s.token = $1`,
    [token]
  );
  if (!rows[0]) return null;
  const session = rows[0];
  if (new Date(session.expires_at) < new Date() || !session.is_active) {
    await query(`DELETE FROM admin_sessions WHERE id = $1`, [session.id]).catch(() => {});
    return null;
  }
  return session;
}

export async function adminLogin(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const { rows } = await query(
    `SELECT id, email, password_hash,
            COALESCE(full_name, 'Administrator') AS full_name,
            COALESCE(role, 'superadmin') AS role,
            COALESCE(permissions, '{}') AS permissions,
            COALESCE(is_active, true) AS is_active
     FROM admin_credentials WHERE email = $1`,
    [normalized]
  );
  const admin = rows[0];
  const valid = verifyPasswordHash(password, admin?.password_hash || DUMMY_SCRYPT);
  if (!admin || !valid) return null;
  if (!admin.is_active) {
    throw new ApiError(403, 'This staff account has been deactivated. Contact the Superadmin.');
  }

  const token = generateSessionToken();
  const expires = new Date(Date.now() + 12 * 60 * 60 * 1000);

  await query(`DELETE FROM admin_sessions WHERE expires_at < NOW()`).catch(() => {});
  await query(
    `INSERT INTO admin_sessions (admin_id, token, expires_at) VALUES ($1, $2, $3)`,
    [admin.id, token, expires.toISOString()]
  );

  await query(
    `UPDATE admin_credentials SET last_login_at = NOW() WHERE id = $1`,
    [admin.id]
  );

  return {
    token,
    expires_at: expires.toISOString(),
    email: admin.email,
    full_name: admin.full_name,
    role: admin.role,
    permissions: admin.permissions,
  };
}

export async function adminLogout(token: string) {
  await query(`DELETE FROM admin_sessions WHERE token = $1`, [token]);
}

export async function adminChangePassword(token: string, currentPassword: string, newPassword: string) {
  const session = await verifyAdminSession(token);
  if (!session) throw new ApiError(401, 'Session expired');

  const { rows } = await query(
    `SELECT id, password_hash FROM admin_credentials WHERE id = $1`,
    [session.admin_id]
  );
  const admin = rows[0];
  if (!admin) throw new ApiError(404, 'Admin account not found');

  if (!verifyPasswordHash(currentPassword, admin.password_hash)) {
    throw new ApiError(403, 'Current password is incorrect');
  }

  const nextHash = hashPassword(newPassword);
  await query(
    `UPDATE admin_credentials SET password_hash = $1 WHERE id = $2`,
    [nextHash, admin.id]
  );
}

export async function adminGetEmail(token: string) {
  const session = await verifyAdminSession(token);
  if (!session) throw new ApiError(401, 'Session expired');

  const { rows } = await query(
    `SELECT email, last_login_at FROM admin_credentials WHERE id = $1`,
    [session.admin_id]
  );
  return rows[0] || null;
}

/* ---------- Admin: student management (never selects password_hash) ---------- */

export async function adminListStudents(filters?: { search?: string; status?: string; approval_status?: string }) {
  let sql = `
    SELECT s.id,
           s.email,
           s.full_name,
           s.phone,
           s.class_label,
           s.guardian_name,
           s.guardian_phone,
           s.roll_number,
           s.batch_id,
           s.approval_status,
           s.address,
           s.status,
           s.notes,
           s.created_at,
           s.updated_at,
           b.name AS batch_name,
           (SELECT count(*)::int FROM student_enrollments e WHERE e.student_id = s.id AND e.status = 'active') AS enrollment_count,
           (SELECT count(*)::int FROM test_attempts a WHERE a.student_user_id = s.id OR (a.student_user_id IS NULL AND lower(a.student_name) = lower(s.full_name))) AS attempt_count
    FROM students s
    LEFT JOIN batches b ON s.batch_id = b.id
  `;
  const params: unknown[] = [];
  const conds: string[] = [];

  if (filters?.status && filters.status !== 'all') {
    params.push(filters.status);
    conds.push(`s.status = $${params.length}`);
  }
  if (filters?.approval_status && ['pending', 'approved', 'rejected'].includes(filters.approval_status)) {
    params.push(filters.approval_status);
    conds.push(`s.approval_status = $${params.length}`);
  }
  if (filters?.search?.trim()) {
    const q = `%${filters.search.trim()}%`;
    params.push(q, q, q, q, q, q);
    conds.push(
      `(s.full_name ILIKE $${params.length - 5} OR s.email ILIKE $${params.length - 4} OR s.phone ILIKE $${params.length - 3} OR s.guardian_phone ILIKE $${params.length - 2} OR s.class_label ILIKE $${params.length - 1} OR s.roll_number ILIKE $${params.length})`
    );
  }
  if (conds.length > 0) sql += ` WHERE ${conds.join(' AND ')}`;
  sql += ` ORDER BY s.created_at DESC LIMIT 1000`;

  const { rows } = await query(sql, params);
  return rows;
}

export async function adminGetStudentDetails(studentId: string) {
  if (!UUID_RE.test(studentId)) throw new ApiError(400, 'Invalid student id');
  const { rows } = await query(
    `SELECT id, email, full_name, phone, class_label, guardian_name, guardian_phone,
            roll_number, batch_id, approval_status, address, status, notes, created_at, updated_at
     FROM students
     WHERE id = $1`,
    [studentId]
  );
  const student = rows[0];
  if (!student) throw new ApiError(404, 'Student not found');

  const [enrollments, attempts, courses, batches] = await Promise.all([
    query(
      `SELECT e.id, e.student_id, e.course_id, e.status, e.notes, e.enrolled_at,
              c.title AS course_title, c.slug AS course_slug, c.grades AS course_grades, c.mode AS course_mode
       FROM student_enrollments e
       JOIN courses c ON e.course_id = c.id
       WHERE e.student_id = $1
       ORDER BY e.enrolled_at DESC`,
      [studentId]
    ),
    getStudentAttempts(studentId, student.full_name),
    query(`SELECT id, title, grades, mode FROM courses ORDER BY sort_order ASC, title ASC`),
    query(`SELECT id, name, class_label, mode FROM batches WHERE status IN ('active','upcoming') ORDER BY name ASC`),
  ]);

  return {
    student,
    enrollments: enrollments.rows,
    attempts,
    courses: courses.rows,
    batches: batches.rows,
  };
}

export async function adminCreateStudent(data: {
  email: string;
  password?: string;
  full_name: string;
  phone?: string;
  class_label?: string;
  guardian_name?: string;
  guardian_phone?: string;
  roll_number?: string;
  batch_id?: string | null;
  approval_status?: 'pending' | 'approved' | 'rejected';
  address?: string;
  status?: 'active' | 'inactive';
  notes?: string;
}) {
  const normalized = data.email.trim().toLowerCase();
  const rawPw = data.password && data.password.length >= 6 ? data.password : crypto.randomBytes(24).toString('hex');
  const hash = hashPassword(rawPw);
  const phone = (data.phone || '').replace(/\D/g, '').slice(-10);
  const guardianPhone = (data.guardian_phone || '').replace(/\D/g, '').slice(-10);
  const batchId = data.batch_id && UUID_RE.test(data.batch_id) ? data.batch_id : null;
  const approval = data.approval_status && ['pending', 'approved', 'rejected'].includes(data.approval_status)
    ? data.approval_status
    : 'approved';

  const { rows } = await query(
    `INSERT INTO students (
       email, password_hash, full_name, phone, class_label,
       guardian_name, guardian_phone, roll_number, batch_id, approval_status,
       address, status, notes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING id, email, full_name, phone, class_label, guardian_name, guardian_phone,
               roll_number, batch_id, approval_status, address, status, notes, created_at`,
    [
      normalized,
      hash,
      data.full_name.trim(),
      phone,
      (data.class_label || '').trim(),
      (data.guardian_name || '').trim(),
      guardianPhone,
      (data.roll_number || '').trim(),
      batchId,
      approval,
      (data.address || '').trim(),
      data.status === 'inactive' ? 'inactive' : 'active',
      (data.notes || '').trim(),
    ]
  );

  const created = rows[0];
  if (created && guardianPhone.length === 10) {
    const parentRes = await query(
      `INSERT INTO parents (full_name, phone)
       VALUES ($1, $2)
       ON CONFLICT (phone) DO UPDATE SET full_name = CASE WHEN parents.full_name = 'Parent / Guardian' AND EXCLUDED.full_name <> '' THEN EXCLUDED.full_name ELSE parents.full_name END
       RETURNING id`,
      [(data.guardian_name || '').trim() || 'Parent / Guardian', guardianPhone]
    );
    if (parentRes.rows[0]?.id) {
      await query(
        `INSERT INTO parent_students (parent_id, student_id, relationship)
         VALUES ($1, $2, 'Guardian')
         ON CONFLICT (parent_id, student_id) DO NOTHING`,
        [parentRes.rows[0].id, created.id]
      ).catch(() => {});
    }
  }
  return created;
}

export async function adminUpdateStudent(
  studentId: string,
  data: {
    full_name?: string;
    phone?: string;
    class_label?: string;
    guardian_name?: string;
    guardian_phone?: string;
    roll_number?: string;
    batch_id?: string | null;
    approval_status?: 'pending' | 'approved' | 'rejected';
    address?: string;
    status?: 'active' | 'inactive';
    notes?: string;
  }
) {
  if (!UUID_RE.test(studentId)) throw new ApiError(400, 'Invalid student id');
  const sets: string[] = [];
  const params: unknown[] = [];

  if (typeof data.full_name === 'string') {
    params.push(data.full_name.trim());
    sets.push(`full_name = $${params.length}`);
  }
  if (typeof data.phone === 'string') {
    params.push(data.phone.replace(/\D/g, '').slice(-10));
    sets.push(`phone = $${params.length}`);
  }
  if (typeof data.class_label === 'string') {
    params.push(data.class_label.trim());
    sets.push(`class_label = $${params.length}`);
  }
  if (typeof data.guardian_name === 'string') {
    params.push(data.guardian_name.trim());
    sets.push(`guardian_name = $${params.length}`);
  }
  if (typeof data.guardian_phone === 'string') {
    params.push(data.guardian_phone.replace(/\D/g, '').slice(-10));
    sets.push(`guardian_phone = $${params.length}`);
  }
  if (typeof data.roll_number === 'string') {
    params.push(data.roll_number.trim());
    sets.push(`roll_number = $${params.length}`);
  }
  if (data.batch_id === null || data.batch_id === '') {
    params.push(null);
    sets.push(`batch_id = $${params.length}`);
  } else if (typeof data.batch_id === 'string' && UUID_RE.test(data.batch_id)) {
    params.push(data.batch_id);
    sets.push(`batch_id = $${params.length}`);
  }
  if (data.approval_status && ['pending', 'approved', 'rejected'].includes(data.approval_status)) {
    params.push(data.approval_status);
    sets.push(`approval_status = $${params.length}`);
  }
  if (typeof data.address === 'string') {
    params.push(data.address.trim());
    sets.push(`address = $${params.length}`);
  }
  if (data.status === 'active' || data.status === 'inactive') {
    params.push(data.status);
    sets.push(`status = $${params.length}`);
  }
  if (typeof data.notes === 'string') {
    params.push(data.notes);
    sets.push(`notes = $${params.length}`);
  }

  if (sets.length === 0) throw new ApiError(400, 'No valid fields to update');
  params.push(studentId);

  const { rows } = await query(
    `UPDATE students SET ${sets.join(', ')} WHERE id = $${params.length}
     RETURNING id, email, full_name, phone, class_label, guardian_name, guardian_phone,
               roll_number, batch_id, approval_status, address, status, notes, created_at, updated_at`,
    params
  );
  if (!rows[0]) throw new ApiError(404, 'Student not found');

  const updated = rows[0];
  if (updated.guardian_phone && updated.guardian_phone.length === 10) {
    const parentRes = await query(
      `INSERT INTO parents (full_name, phone)
       VALUES ($1, $2)
       ON CONFLICT (phone) DO UPDATE SET full_name = CASE WHEN parents.full_name = 'Parent / Guardian' AND EXCLUDED.full_name <> '' THEN EXCLUDED.full_name ELSE parents.full_name END
       RETURNING id`,
      [updated.guardian_name || 'Parent / Guardian', updated.guardian_phone]
    );
    if (parentRes.rows[0]?.id) {
      await query(
        `INSERT INTO parent_students (parent_id, student_id, relationship)
         VALUES ($1, $2, 'Guardian')
         ON CONFLICT (parent_id, student_id) DO NOTHING`,
        [parentRes.rows[0].id, updated.id]
      ).catch(() => {});
    }
  }

  if (data.status === 'inactive' || data.approval_status === 'rejected') {
    await query(`DELETE FROM student_sessions WHERE student_id = $1`, [studentId]).catch(() => {});
  }
  return updated;
}

export async function adminResetStudentPassword(studentId: string, newPassword: string) {
  if (!UUID_RE.test(studentId)) throw new ApiError(400, 'Invalid student id');
  const nextHash = hashPassword(newPassword);
  const { rows } = await query(
    `UPDATE students SET password_hash = $1 WHERE id = $2 RETURNING id`,
    [nextHash, studentId]
  );
  if (!rows[0]) throw new ApiError(404, 'Student not found');
  await query(`DELETE FROM student_sessions WHERE student_id = $1`, [studentId]).catch(() => {});
}

export async function adminDeleteStudent(studentId: string) {
  if (!UUID_RE.test(studentId)) throw new ApiError(400, 'Invalid student id');
  const { rows } = await query(
    `DELETE FROM students WHERE id = $1 RETURNING id, email, full_name`,
    [studentId]
  );
  if (!rows[0]) throw new ApiError(404, 'Student not found');
  return rows[0];
}

export async function adminSetStudentEnrollment(
  studentId: string,
  courseId: string,
  status: 'active' | 'completed' | 'paused' = 'active',
  notes = ''
) {
  if (!UUID_RE.test(studentId) || !UUID_RE.test(courseId)) {
    throw new ApiError(400, 'Invalid student or course id');
  }
  const { rows } = await query(
    `INSERT INTO student_enrollments (student_id, course_id, status, notes)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (student_id, course_id)
     DO UPDATE SET status = EXCLUDED.status, notes = EXCLUDED.notes
     RETURNING *`,
    [studentId, courseId, status, notes]
  );
  return rows[0];
}

export async function adminRemoveStudentEnrollment(enrollmentId: string) {
  if (!UUID_RE.test(enrollmentId)) throw new ApiError(400, 'Invalid enrollment id');
  const { rows } = await query(
    `DELETE FROM student_enrollments WHERE id = $1 RETURNING *`,
    [enrollmentId]
  );
  return rows[0] || null;
}

/* ---------- Enquiry ---------- */

export async function insertEnquiry(data: {
  student_name: string;
  parent_name: string | null;
  mobile: string;
  email: string | null;
  class_interested: string;
  subject: string | null;
  preferred_mode: string;
  message: string | null;
  source_page: string;
}) {
  const { rows } = await query(
    `INSERT INTO enquiries (student_name, parent_name, mobile, email, class_interested, subject, preferred_mode, message, source_page)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      data.student_name, data.parent_name, data.mobile, data.email,
      data.class_interested, data.subject, data.preferred_mode, data.message, data.source_page,
    ]
  );
  return rows[0];
}

/* ---------- Admin: audit log & dashboard stats ---------- */

export async function writeAuditLog(data: {
  admin_id: string;
  admin_email: string;
  action: string;
  table_name: string;
  record_id: string | null;
  details: unknown;
}) {
  await query(
    `INSERT INTO audit_logs (admin_id, admin_email, action, table_name, record_id, details)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [data.admin_id, data.admin_email, data.action, data.table_name, data.record_id, JSON.stringify(data.details)]
  );
}

export async function getDashboardStats() {
  const { rows } = await query(
    `SELECT
       (SELECT count(*)::int FROM enquiries) AS enquiries,
       (SELECT count(*)::int FROM enquiries WHERE status = 'New') AS new_enquiries,
       (SELECT count(*)::int FROM courses) AS courses,
       (SELECT count(*)::int FROM faculty) AS faculty,
       (SELECT count(*)::int FROM question_papers) AS question_papers,
       (SELECT count(*)::int FROM study_materials) AS study_materials,
       (SELECT count(*)::int FROM ebooks) AS ebooks,
       (SELECT count(*)::int FROM test_series) AS test_series,
       (SELECT count(*)::int FROM tests) AS tests,
       (
         (SELECT count(*)::int FROM question_papers) +
         (SELECT count(*)::int FROM study_materials) +
         (SELECT count(*)::int FROM ebooks)
       ) AS resources,
       (SELECT count(*)::int FROM students) AS students,
       (SELECT count(*)::int FROM students WHERE status = 'active') AS active_students,
       (SELECT count(*)::int FROM test_attempts WHERE status = 'submitted') AS attempts`
  );
  return rows[0];
}

export async function getDashboardActivity() {
  const [recentRegistrations, recentTestActivity] = await Promise.all([
    query(
      `SELECT id, full_name, email, class_label, status, created_at
       FROM students
       ORDER BY created_at DESC
       LIMIT 5`
    ),
    query(
      `SELECT a.id,
              a.student_name,
              COALESCE(t.title, 'Practice Test') AS test_title,
              a.status,
              COALESCE(a.score, 0)::float AS score,
              COALESCE(a.total_marks, 0)::float AS total_marks,
              COALESCE(a.percentage, 0)::float AS percentage,
              COALESCE(a.submitted_at, a.created_at) AS activity_at
       FROM test_attempts a
       LEFT JOIN tests t ON a.test_id = t.id
       ORDER BY COALESCE(a.submitted_at, a.created_at) DESC
       LIMIT 5`
    ),
  ]);

  return {
    recentRegistrations: recentRegistrations.rows,
    recentTestActivity: recentTestActivity.rows,
  };
}

/* ---------- Student: test attempts & enrollments ---------- */

export async function getStudentAttempts(studentUserId: string, studentName?: string) {
  const { rows } = await query(
    `SELECT a.id,
            a.test_id,
            COALESCE(t.title, 'Practice Test') AS test_title,
            COALESCE(t.subject, '') AS subject,
            COALESCE(t.class_label, '') AS class_label,
            a.status,
            COALESCE(a.score, 0)::float AS score,
            COALESCE(a.total_marks, 0)::float AS total_marks,
            COALESCE(a.correct_count, 0) AS correct_count,
            COALESCE(a.wrong_count, 0) AS wrong_count,
            COALESCE(a.unanswered_count, 0) AS unanswered_count,
            COALESCE(a.percentage, 0)::float AS percentage,
            a.submitted_at,
            a.created_at
     FROM test_attempts a
     LEFT JOIN tests t ON a.test_id = t.id
     WHERE a.student_user_id = $1
        OR (a.student_user_id IS NULL AND $2::text IS NOT NULL AND $2 <> '' AND lower(a.student_name) = lower($2))
     ORDER BY a.created_at DESC
     LIMIT 100`,
    [studentUserId, studentName || null]
  );
  return rows;
}

export async function getStudentEnrollments(studentId: string) {
  const { rows } = await query(
    `SELECT e.id,
            e.student_id,
            e.course_id,
            e.status,
            e.notes,
            e.enrolled_at,
            c.title AS course_title,
            c.slug AS course_slug,
            c.grades AS course_grades,
            c.mode AS course_mode
     FROM student_enrollments e
     JOIN courses c ON e.course_id = c.id
     WHERE e.student_id = $1
     ORDER BY e.enrolled_at DESC`,
    [studentId]
  );
  return rows;
}

/* ---------- Student auth ---------- */

export async function studentRegister(
  email: string,
  password: string,
  fullName: string,
  phone = '',
  classLabel = ''
) {
  const normalized = email.trim().toLowerCase();
  const cleanName = fullName.trim();
  const existing = await query(`SELECT id FROM students WHERE email = $1`, [normalized]);
  if (existing.rows.length > 0) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = hashPassword(password);
  try {
    const { rows } = await query(
      `INSERT INTO students (email, password_hash, full_name, phone, class_label)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, full_name, phone, class_label, status`,
      [normalized, passwordHash, cleanName, phone.trim(), classLabel.trim()]
    );
    return rows[0];
  } catch (err: any) {
    if (err?.code === '23505') {
      throw new ApiError(409, 'An account with this email already exists');
    }
    throw err;
  }
}

export async function studentLogin(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const { rows } = await query(
    `SELECT id, email, password_hash, full_name, phone, class_label, status
     FROM students
     WHERE email = $1`,
    [normalized]
  );
  const student = rows[0];
  const valid = verifyPasswordHash(password, student?.password_hash || DUMMY_SCRYPT);
  if (!student || !valid) return null;

  if (student.status === 'inactive') {
    throw new ApiError(403, 'Your student account is currently inactive. Please contact the academy office.');
  }

  const token = generateSessionToken();
  const expires = new Date(Date.now() + 12 * 60 * 60 * 1000);

  await query(`DELETE FROM student_sessions WHERE expires_at < NOW()`).catch(() => {});
  await query(
    `INSERT INTO student_sessions (student_id, token, expires_at) VALUES ($1, $2, $3)`,
    [student.id, token, expires.toISOString()]
  );

  return {
    token,
    expires_at: expires.toISOString(),
    email: student.email,
    full_name: student.full_name,
    phone: student.phone,
    class_label: student.class_label,
    status: student.status,
  };
}

export async function studentLogout(token: string) {
  await query(`DELETE FROM student_sessions WHERE token = $1`, [token]);
}

export async function verifyStudentSession(token: string) {
  const { rows } = await query(
    `SELECT s.id, s.email, s.full_name, s.phone, s.class_label, s.status, s.created_at,
            s.guardian_name, s.guardian_phone, s.roll_number, s.batch_id, s.approval_status, s.address,
            b.name AS batch_name,
            ss.id AS session_id, ss.expires_at
     FROM student_sessions ss
     JOIN students s ON ss.student_id = s.id
     LEFT JOIN batches b ON s.batch_id = b.id
     WHERE ss.token = $1`,
    [token]
  );
  if (!rows[0]) return null;
  const session = rows[0];
  if (new Date(session.expires_at) < new Date() || session.status !== 'active') {
    await query(`DELETE FROM student_sessions WHERE id = $1`, [session.session_id]).catch(() => {});
    return null;
  }
  return {
    id: session.id,
    email: session.email,
    full_name: session.full_name,
    phone: session.phone,
    class_label: session.class_label,
    guardian_name: session.guardian_name || '',
    guardian_phone: session.guardian_phone || '',
    roll_number: session.roll_number || '',
    batch_id: session.batch_id || null,
    batch_name: session.batch_name || '',
    approval_status: session.approval_status || 'approved',
    address: session.address || '',
    status: session.status,
    created_at: session.created_at,
  };
}

export async function updateStudentProfile(
  token: string,
  data: { full_name?: string; phone?: string; class_label?: string; address?: string }
) {
  const student = await verifyStudentSession(token);
  if (!student) throw new ApiError(401, 'Session expired');

  const fullName = typeof data.full_name === 'string' && data.full_name.trim().length >= 2
    ? data.full_name.trim().slice(0, 120)
    : student.full_name;
  const classLabel = typeof data.class_label === 'string' ? data.class_label.trim().slice(0, 60) : student.class_label;
  const address = typeof data.address === 'string' ? data.address.trim().slice(0, 400) : student.address;

  // Registered login mobile (phone) is intentionally immutable via self-service
  // to prevent OTP account takeover / duplicate login-number collisions.
  const { rows } = await query(
    `UPDATE students
     SET full_name = $1, class_label = $2, address = $3
     WHERE id = $4
     RETURNING id, email, full_name, phone, class_label, guardian_name, guardian_phone, roll_number, batch_id, approval_status, address, status`,
    [fullName, classLabel, address, student.id]
  );
  return rows[0];
}

export async function studentChangePassword(token: string, currentPassword: string, newPassword: string) {
  const student = await verifyStudentSession(token);
  if (!student) throw new ApiError(401, 'Session expired');

  const { rows } = await query(
    `SELECT password_hash FROM students WHERE id = $1`,
    [student.id]
  );
  if (!rows[0]) throw new ApiError(404, 'Student not found');

  if (!verifyPasswordHash(currentPassword, rows[0].password_hash)) {
    throw new ApiError(403, 'Current password is incorrect');
  }

  const nextHash = hashPassword(newPassword);
  await query(
    `UPDATE students SET password_hash = $1 WHERE id = $2`,
    [nextHash, student.id]
  );
}

export async function requestStudentPasswordReset(email: string) {
  const normalized = email.trim().toLowerCase();
  const { rows } = await query(`SELECT id FROM students WHERE email = $1`, [normalized]);
  if (!rows[0]) return { created: false };

  const studentId = rows[0].id;
  const token = generateSessionToken();
  const expires = new Date(Date.now() + 30 * 60 * 1000);

  await withTransaction(async (client) => {
    await client.query(`DELETE FROM student_password_resets WHERE student_id = $1 AND used_at IS NULL`, [
      studentId,
    ]);
    await client.query(
      `INSERT INTO student_password_resets (student_id, token, expires_at) VALUES ($1, $2, $3)`,
      [studentId, token, expires.toISOString()]
    );
  });

  return { created: true };
}
