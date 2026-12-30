import crypto from 'node:crypto';
import { query, withTransaction } from '@/lib/db';
import { ApiError } from '@/lib/queries';
import { getOtpConfig, maskMobile, normalizeIndianMobile, sendOtpSms } from '@/lib/sms';
import { getMaygamConfig, type MaygamSmsStatus } from '@/lib/sms/maygams';
import { STAFF_PERMISSIONS, type StaffRole } from '@/lib/rbac';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateNumericOtp(length: number): string {
  const min = 10 ** (length - 1);
  const max = 10 ** length;
  return String(crypto.randomInt(min, max));
}

function getOtpSecret(): string {
  const configured = process.env.OTP_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  const maygamKey = process.env.MAYGAM_API_KEY?.trim();
  if (maygamKey) {
    // Domain-separated HMAC key derived from server-only MAYGAM_API_KEY
    // so OTP hashing stays cryptographically strong without requiring a separate OTP_SECRET env var.
    return crypto
      .createHmac('sha256', maygamKey)
      .update('ssc-otp-hmac-key-v1')
      .digest('hex');
  }
  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'Maygam SMS Gateway is not configured (missing MAYGAM_API_KEY).');
  }
  return configured || 'ssc-local-dev-otp-secret-do-not-use-in-prod';
}

function hashOtp(otp: string, phone: string, portal: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const pepper = getOtpSecret();
  const digest = crypto
    .createHmac('sha256', `${pepper}:${salt}`)
    .update(`${portal}:${phone}:${otp}`)
    .digest('hex');
  return `hmac$${salt}$${digest}`;
}

function verifyOtpHash(otp: string, phone: string, portal: string, stored: string): boolean {
  const parts = (stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'hmac') return false;
  const pepper = getOtpSecret();
  const actual = crypto
    .createHmac('sha256', `${pepper}:${parts[1]}`)
    .update(`${portal}:${phone}:${otp}`)
    .digest('hex');
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(parts[2], 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

const DUMMY_SCRYPT =
  'scrypt$00000000000000000000000000000000$' + '0'.repeat(128);

export function hashAccountPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyAccountPassword(password: string, stored: string): boolean {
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

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

/* ---------- Public v3 queries ---------- */

export async function getPublishedHeroSlides() {
  const { rows } = await query(
    `SELECT * FROM hero_slides WHERE is_active = true ORDER BY sort_order ASC, created_at ASC`
  );
  return rows;
}

export async function getUpcomingBatches() {
  const { rows } = await query(
    `SELECT b.*, c.title AS course_title, c.slug AS course_slug,
            COALESCE(ac.full_name, '') AS teacher_name
     FROM batches b
     LEFT JOIN courses c ON b.course_id = c.id
     LEFT JOIN admin_credentials ac ON b.teacher_id = ac.id
     WHERE b.status IN ('active', 'upcoming')
     ORDER BY b.is_upcoming DESC, b.start_date ASC NULLS LAST, b.created_at DESC
     LIMIT 12`
  );
  return rows;
}

/* ---------- Mobile OTP Auth (Student & Parent) ---------- */

export async function requestMobileOtp(
  rawPhone: string,
  portal: 'student' | 'parent',
  ipAddress: string
) {
  const phone = normalizeIndianMobile(rawPhone);
  if (!phone) {
    throw new ApiError(400, 'Enter a valid 10-digit Indian mobile number.');
  }

  // Per-IP & per-phone hourly rate limit
  const [phoneRate, ipRate] = await Promise.all([
    query(
      `SELECT count(*)::int AS c FROM otp_verifications
       WHERE phone = $1 AND portal = $2 AND created_at > NOW() - INTERVAL '15 minutes'`,
      [phone, portal]
    ),
    query(
      `SELECT count(*)::int AS c FROM otp_verifications
       WHERE ip_address = $1 AND created_at > NOW() - INTERVAL '15 minutes'`,
      [ipAddress]
    ),
  ]);

  if ((phoneRate.rows[0]?.c || 0) >= 5) {
    throw new ApiError(429, 'Too many OTP requests for this number. Please try again after 15 minutes.');
  }
  if ((ipRate.rows[0]?.c || 0) >= 20) {
    throw new ApiError(429, 'Too many requests from this network. Please try again later.');
  }

  // Resend cooldown check (applies even if the previous OTP was already used)
  const recent = await query(
    `SELECT resend_after FROM otp_verifications
     WHERE phone = $1 AND portal = $2
     ORDER BY created_at DESC LIMIT 1`,
    [phone, portal]
  );
  if (recent.rows[0] && new Date(recent.rows[0].resend_after) > new Date()) {
    const waitSec = Math.ceil((new Date(recent.rows[0].resend_after).getTime() - Date.now()) / 1000);
    throw new ApiError(429, `Please wait ${waitSec} seconds before requesting another OTP.`);
  }

  // Verify pre-registered approved identity (exact 10-digit match)
  if (portal === 'student') {
    const stu = await query(
      `SELECT id, status, approval_status FROM students
       WHERE RIGHT(regexp_replace(phone, '\\D', '', 'g'), 10) = $1 LIMIT 1`,
      [phone]
    );
    if (!stu.rows[0]) {
      throw new ApiError(
        404,
        'This mobile number is not registered in our student records. Please contact Second School Classes administration.'
      );
    }
    if (stu.rows[0].approval_status !== 'approved' || stu.rows[0].status !== 'active') {
      throw new ApiError(
        403,
        'Your student account is pending approval or inactive. Please contact the coaching office.'
      );
    }
  } else {
    const [parentMatch, guardianMatch] = await Promise.all([
      query(
        `SELECT id, status FROM parents WHERE RIGHT(regexp_replace(phone, '\\D', '', 'g'), 10) = $1 LIMIT 1`,
        [phone]
      ),
      query(
        `SELECT id FROM students
         WHERE RIGHT(regexp_replace(guardian_phone, '\\D', '', 'g'), 10) = $1
           AND approval_status = 'approved' AND status = 'active'
         LIMIT 1`,
        [phone]
      ),
    ]);
    if (!parentMatch.rows[0] && !guardianMatch.rows[0]) {
      throw new ApiError(
        404,
        'This mobile number is not linked as a registered parent/guardian number. Please contact the coaching office.'
      );
    }
    if (parentMatch.rows[0] && parentMatch.rows[0].status !== 'active') {
      throw new ApiError(403, 'Your parent account is currently inactive. Please contact the coaching office.');
    }
  }

  // Ensure Maygam SMS Gateway configuration exists before generating/sending OTP
  const maygamCfg = getMaygamConfig();
  if (!maygamCfg.configured) {
    throw new ApiError(503, maygamCfg.error || 'Maygam SMS Gateway is not configured.');
  }
  getOtpSecret();

  const otpCfg = getOtpConfig();
  const otpCode = generateNumericOtp(otpCfg.length);
  const idempotencyKey = `ssc-otp-${portal}-${crypto.randomUUID()}`;

  const delivery = await sendOtpSms(phone, otpCode, portal, {
    expirySeconds: otpCfg.expirySeconds,
    idempotencyKey,
  });
  if (!delivery.sent) {
    throw new ApiError(delivery.httpStatus || 503, delivery.error || 'Maygam SMS Gateway is unavailable.');
  }

  const otpHash = hashOtp(otpCode, phone, portal);
  const expiresAt = new Date(Date.now() + otpCfg.expirySeconds * 1000);
  const resendAfter = new Date(Date.now() + otpCfg.resendCooldownSeconds * 1000);

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE otp_verifications SET used_at = NOW()
       WHERE phone = $1 AND portal = $2 AND used_at IS NULL`,
      [phone, portal]
    );
    await client.query(
      `INSERT INTO otp_verifications (
         phone, portal, otp_hash, max_attempts, expires_at, resend_after, ip_address,
         sms_provider, gateway_job_id, gateway_status, gateway_updated_at, segment_count
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), $11)`,
      [
        phone,
        portal,
        otpHash,
        otpCfg.maxAttempts,
        expiresAt.toISOString(),
        resendAfter.toISOString(),
        ipAddress,
        delivery.provider,
        delivery.jobId,
        delivery.status,
        delivery.segmentCount,
      ]
    );
  });

  return {
    ok: true,
    maskedMobile: maskMobile(phone),
    otpLength: otpCfg.length,
    expiresInSeconds: otpCfg.expirySeconds,
    resendInSeconds: otpCfg.resendCooldownSeconds,
    delivery: {
      provider: delivery.provider,
      messageId: delivery.jobId,
      status: delivery.status,
      delivered: delivery.delivered,
      idempotent: delivery.idempotent,
      segmentCount: delivery.segmentCount,
    },
  };
}

export async function updateOtpGatewayStatus(
  gatewayJobId: string,
  status: MaygamSmsStatus,
  reason?: string | null
) {
  const { rows } = await query(
    `UPDATE otp_verifications
     SET gateway_status = $1,
         gateway_reason = COALESCE($2, gateway_reason),
         gateway_updated_at = NOW()
     WHERE gateway_job_id = $3
     RETURNING id, gateway_job_id, gateway_status, gateway_reason, gateway_updated_at`,
    [status, reason ? String(reason).slice(0, 120) : null, gatewayJobId]
  );
  return rows[0] || null;
}

async function consumeValidOtp(phone: string, otp: string, portal: 'student' | 'parent') {
  const { rows } = await query(
    `SELECT * FROM otp_verifications
     WHERE phone = $1 AND portal = $2 AND used_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [phone, portal]
  );
  const rec = rows[0];
  if (!rec) {
    throw new ApiError(401, 'OTP expired or not found. Please request a new OTP.');
  }
  if (new Date(rec.expires_at) < new Date()) {
    await query(`UPDATE otp_verifications SET used_at = NOW() WHERE id = $1`, [rec.id]).catch(() => {});
    throw new ApiError(401, 'This OTP has expired. Please request a new OTP.');
  }
  if (rec.attempts >= rec.max_attempts) {
    await query(`UPDATE otp_verifications SET used_at = NOW() WHERE id = $1`, [rec.id]).catch(() => {});
    throw new ApiError(429, 'Maximum OTP verification attempts exceeded. Please request a new OTP.');
  }

  const matched = verifyOtpHash(otp, phone, portal, rec.otp_hash);
  if (!matched) {
    const nextAttempts = Number(rec.attempts || 0) + 1;
    const maxAttempts = Number(rec.max_attempts || 5);
    if (nextAttempts >= maxAttempts) {
      await query(
        `UPDATE otp_verifications SET attempts = $1, used_at = NOW() WHERE id = $2`,
        [nextAttempts, rec.id]
      );
      throw new ApiError(429, 'Maximum OTP verification attempts exceeded. Please request a new OTP.');
    }
    await query(`UPDATE otp_verifications SET attempts = $1 WHERE id = $2`, [nextAttempts, rec.id]);
    throw new ApiError(401, 'Invalid OTP. Please double-check and try again.');
  }

  const consumed = await query(
    `UPDATE otp_verifications SET used_at = NOW() WHERE id = $1 AND used_at IS NULL RETURNING id`,
    [rec.id]
  );
  if (!consumed.rows[0]) {
    throw new ApiError(401, 'This OTP has already been used. Please request a new OTP.');
  }
}

async function createPortalSession(
  phone: string,
  portal: 'student' | 'parent',
  options?: { nextPasswordHash?: string }
) {
  const token = generateSessionToken();
  const expires = new Date(Date.now() + 12 * 60 * 60 * 1000);

  if (portal === 'student') {
    const stuRes = await query(
      `SELECT id, email, full_name, phone, class_label, guardian_name, roll_number, batch_id, status, approval_status
       FROM students
       WHERE RIGHT(regexp_replace(phone, '\\D', '', 'g'), 10) = $1
         AND approval_status = 'approved' AND status = 'active'
       LIMIT 1`,
      [phone]
    );
    const student = stuRes.rows[0];
    if (!student) throw new ApiError(404, 'Student record not found or inactive.');

    if (options?.nextPasswordHash) {
      await query(`UPDATE students SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
        options.nextPasswordHash,
        student.id,
      ]);
      await query(`DELETE FROM student_sessions WHERE student_id = $1`, [student.id]).catch(() => {});
    }

    await query(`DELETE FROM student_sessions WHERE expires_at < NOW()`).catch(() => {});
    await query(
      `INSERT INTO student_sessions (student_id, token, expires_at) VALUES ($1, $2, $3)`,
      [student.id, token, expires.toISOString()]
    );
    return {
      portal: 'student' as const,
      token,
      expires_at: expires.toISOString(),
      user: student,
    };
  }

  const parent = await withTransaction(async (client) => {
    const studentMatches = await client.query(
      `SELECT id, guardian_name FROM students
       WHERE RIGHT(regexp_replace(guardian_phone, '\\D', '', 'g'), 10) = $1
         AND approval_status = 'approved' AND status = 'active'`,
      [phone]
    );
    const fallbackName = studentMatches.rows[0]?.guardian_name?.trim() || 'Parent / Guardian';
    const pRes = await client.query(
      options?.nextPasswordHash
        ? `INSERT INTO parents (full_name, phone, status, password_hash)
           VALUES ($1, $2, 'active', $3)
           ON CONFLICT (phone) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = NOW()
           RETURNING id, full_name, phone, email, status`
        : `INSERT INTO parents (full_name, phone, status)
           VALUES ($1, $2, 'active')
           ON CONFLICT (phone) DO UPDATE SET updated_at = NOW()
           RETURNING id, full_name, phone, email, status`,
      options?.nextPasswordHash ? [fallbackName, phone, options.nextPasswordHash] : [fallbackName, phone]
    );
    const p = pRes.rows[0];
    if (p.status !== 'active') {
      throw new ApiError(403, 'Your parent account is inactive. Please contact the coaching office.');
    }
    for (const s of studentMatches.rows) {
      await client.query(
        `INSERT INTO parent_students (parent_id, student_id, relationship)
         VALUES ($1, $2, 'Guardian')
         ON CONFLICT (parent_id, student_id) DO NOTHING`,
        [p.id, s.id]
      );
    }
    if (options?.nextPasswordHash) {
      await client.query(`DELETE FROM parent_sessions WHERE parent_id = $1`, [p.id]).catch(() => {});
    }
    await client.query(`DELETE FROM parent_sessions WHERE expires_at < NOW()`).catch(() => {});
    await client.query(
      `INSERT INTO parent_sessions (parent_id, token, expires_at) VALUES ($1, $2, $3)`,
      [p.id, token, expires.toISOString()]
    );
    return p;
  });

  return {
    portal: 'parent' as const,
    token,
    expires_at: expires.toISOString(),
    user: parent,
  };
}

export async function verifyMobileOtp(
  rawPhone: string,
  otpInput: string,
  portal: 'student' | 'parent'
) {
  const otpCfg = getOtpConfig();
  const phone = normalizeIndianMobile(rawPhone);
  const otp = String(otpInput || '').replace(/\D/g, '');
  if (!phone || otp.length < 4 || otp.length > 8) {
    throw new ApiError(400, `Enter a valid 10-digit mobile number and ${otpCfg.length}-digit OTP.`);
  }
  await consumeValidOtp(phone, otp, portal);
  return createPortalSession(phone, portal);
}

export async function resetPasswordWithOtp(
  rawPhone: string,
  otpInput: string,
  newPassword: string,
  portal: 'student' | 'parent'
) {
  const otpCfg = getOtpConfig();
  const phone = normalizeIndianMobile(rawPhone);
  const otp = String(otpInput || '').replace(/\D/g, '');
  if (!phone || otp.length < 4 || otp.length > 8) {
    throw new ApiError(400, `Enter a valid 10-digit mobile number and ${otpCfg.length}-digit OTP.`);
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }
  await consumeValidOtp(phone, otp, portal);
  const nextPasswordHash = hashAccountPassword(newPassword);
  return createPortalSession(phone, portal, { nextPasswordHash });
}

export async function loginWithMobilePassword(
  rawPhone: string,
  password: string,
  portal: 'student' | 'parent'
) {
  const phone = normalizeIndianMobile(rawPhone);
  if (!phone || typeof password !== 'string' || !password) {
    throw new ApiError(400, 'Enter a valid 10-digit mobile number and password.');
  }

  if (portal === 'student') {
    const { rows } = await query(
      `SELECT id, password_hash, status, approval_status
       FROM students
       WHERE RIGHT(regexp_replace(phone, '\\D', '', 'g'), 10) = $1
       ORDER BY (approval_status = 'approved' AND status = 'active') DESC
       LIMIT 1`,
      [phone]
    );
    const stu = rows[0];
    const ok = verifyAccountPassword(password, stu?.password_hash || DUMMY_SCRYPT);
    if (!stu || !ok) {
      throw new ApiError(401, 'Invalid mobile number or password. Use OTP or Forgot Password.');
    }
    if (stu.approval_status !== 'approved' || stu.status !== 'active') {
      throw new ApiError(403, 'Account is not active yet. Contact Second School Classes.');
    }
    return createPortalSession(phone, 'student');
  }

  const { rows } = await query(
    `SELECT id, password_hash, status
     FROM parents
     WHERE RIGHT(regexp_replace(phone, '\\D', '', 'g'), 10) = $1
     LIMIT 1`,
    [phone]
  );
  const p = rows[0];
  const ok = verifyAccountPassword(password, p?.password_hash || DUMMY_SCRYPT);
  if (!p || !p.password_hash || !ok) {
    throw new ApiError(401, 'Invalid mobile number or password. Use OTP or Forgot Password.');
  }
  if (p.status !== 'active') {
    throw new ApiError(403, 'Account is inactive. Contact Second School Classes.');
  }
  return createPortalSession(phone, 'parent');
}

export async function adminResetParentPassword(parentId: string, newPassword: string) {
  if (!UUID_RE.test(parentId)) throw new ApiError(400, 'Invalid parent id');
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters.');
  }
  const nextHash = hashAccountPassword(newPassword);
  const { rows } = await query(
    `UPDATE parents SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING id`,
    [nextHash, parentId]
  );
  if (!rows[0]) throw new ApiError(404, 'Parent not found');
  await query(`DELETE FROM parent_sessions WHERE parent_id = $1`, [parentId]).catch(() => {});
}

export async function verifyParentSession(token: string) {
  if (!token) return null;
  const { rows } = await query(
    `SELECT p.id, p.full_name, p.phone, p.email, p.status,
            ps.id AS session_id, ps.expires_at
     FROM parent_sessions ps
     JOIN parents p ON ps.parent_id = p.id
     WHERE ps.token = $1`,
    [token]
  );
  if (!rows[0]) return null;
  if (new Date(rows[0].expires_at) < new Date() || rows[0].status !== 'active') {
    await query(`DELETE FROM parent_sessions WHERE id = $1`, [rows[0].session_id]).catch(() => {});
    return null;
  }
  return {
    id: rows[0].id,
    full_name: rows[0].full_name,
    phone: rows[0].phone,
    email: rows[0].email,
    status: rows[0].status,
  };
}

export async function parentLogout(token: string) {
  await query(`DELETE FROM parent_sessions WHERE token = $1`, [token]);
}

/* ---------- Parent Dashboard Data (strictly linked children only) ---------- */

export async function getParentDashboardData(parentId: string, selectedStudentId?: string) {
  const childrenRes = await query(
    `SELECT s.id, s.full_name, s.email, s.phone, s.class_label, s.roll_number,
            s.status, s.batch_id, b.name AS batch_name, b.schedule_text, b.mode AS batch_mode,
            ps.relationship
     FROM parent_students ps
     JOIN students s ON ps.student_id = s.id
     LEFT JOIN batches b ON s.batch_id = b.id
     WHERE ps.parent_id = $1
     ORDER BY s.full_name ASC`,
    [parentId]
  );

  const children = childrenRes.rows;
  if (children.length === 0) {
    return { children: [], selectedChild: null, summary: null };
  }

  const child =
    (selectedStudentId && children.find((c: any) => c.id === selectedStudentId)) || children[0];

  const [enrollments, attendance, attempts, fees, feedback, announcements, upcomingTests, notifications] =
    await Promise.all([
      query(
        `SELECT e.id, e.status, e.enrolled_at, c.title AS course_title, c.grades, c.mode
         FROM student_enrollments e
         JOIN courses c ON e.course_id = c.id
         WHERE e.student_id = $1 ORDER BY e.enrolled_at DESC`,
        [child.id]
      ),
      query(
        `SELECT attendance_date, status, remarks FROM attendance_records
         WHERE student_id = $1 ORDER BY attendance_date DESC LIMIT 60`,
        [child.id]
      ),
      query(
        `SELECT a.id, COALESCE(t.title, 'Practice Test') AS test_title,
                COALESCE(t.subject, '') AS subject, a.status,
                COALESCE(a.score, 0)::float AS score,
                COALESCE(a.total_marks, 0)::float AS total_marks,
                COALESCE(a.percentage, 0)::float AS percentage,
                a.submitted_at
         FROM test_attempts a
         LEFT JOIN tests t ON a.test_id = t.id
         WHERE a.student_user_id = $1
         ORDER BY COALESCE(a.submitted_at, a.created_at) DESC LIMIT 30`,
        [child.id]
      ),
      query(
        `SELECT id, title, amount_due::float, amount_paid::float, due_date, status,
                receipt_no, payment_method, paid_at, notes
         FROM fee_records WHERE student_id = $1 ORDER BY due_date DESC NULLS LAST, created_at DESC`,
        [child.id]
      ),
      query(
        `SELECT f.id, f.category, f.message, f.created_at,
                COALESCE(ac.full_name, 'Faculty') AS teacher_name
         FROM student_feedback f
         LEFT JOIN admin_credentials ac ON f.teacher_id = ac.id
         WHERE f.student_id = $1 ORDER BY f.created_at DESC LIMIT 20`,
        [child.id]
      ),
      query(
        `SELECT id, title, body, is_pinned, created_at FROM announcements
         WHERE published = true AND audience IN ('all', 'parents')
         ORDER BY is_pinned DESC, created_at DESC LIMIT 10`
      ),
      query(
        `SELECT id, title, subject, class_label, duration_minutes, total_marks, available_from, available_until
         FROM tests WHERE published = true ORDER BY available_from ASC NULLS LAST, created_at DESC LIMIT 6`
      ),
      query(
        `SELECT id, title, body, category, is_read, created_at FROM notifications
         WHERE (recipient_type = 'parent' AND recipient_id = $1) OR recipient_type = 'all'
         ORDER BY created_at DESC LIMIT 20`,
        [parentId]
      ),
    ]);

  const attRows = attendance.rows;
  const presentCount = attRows.filter((r: any) => r.status === 'present' || r.status === 'late').length;
  const attendancePct = attRows.length > 0 ? Math.round((presentCount / attRows.length) * 100) : 0;

  const submittedAttempts = attempts.rows.filter((a: any) => a.status === 'submitted');
  const avgPct =
    submittedAttempts.length > 0
      ? Math.round(
          (submittedAttempts.reduce((acc: number, a: any) => acc + Number(a.percentage || 0), 0) /
            submittedAttempts.length) *
            10
        ) / 10
      : 0;

  const totalDue = fees.rows.reduce((s: number, f: any) => s + Number(f.amount_due || 0), 0);
  const totalPaid = fees.rows.reduce((s: number, f: any) => s + Number(f.amount_paid || 0), 0);

  return {
    children,
    selectedChild: child,
    summary: {
      attendancePct,
      totalClassesRecorded: attRows.length,
      presentCount,
      avgScorePct: avgPct,
      testsCompleted: submittedAttempts.length,
      totalDue,
      totalPaid,
      pendingFees: Math.max(0, totalDue - totalPaid),
    },
    enrollments: enrollments.rows,
    attendance: attRows,
    attempts: attempts.rows,
    fees: fees.rows,
    feedback: feedback.rows,
    announcements: announcements.rows,
    upcomingTests: upcomingTests.rows,
    notifications: notifications.rows,
  };
}

/* ---------- Extended Student Portal Data ---------- */

export async function getStudentPortalExtendedData(studentId: string, batchId?: string | null) {
  const [timetable, attendance, assignments, doubts, feedback, notifications, saved, leaderboard, announcements, fees] =
    await Promise.all([
      batchId
        ? query(
            `SELECT te.*, COALESCE(ac.full_name, '') AS teacher_name
             FROM timetable_entries te
             LEFT JOIN admin_credentials ac ON te.teacher_id = ac.id
             WHERE te.batch_id = $1
             ORDER BY array_position(ARRAY['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], te.day_of_week), te.start_time ASC`,
            [batchId]
          )
        : Promise.resolve({ rows: [] }),
      query(
        `SELECT attendance_date, status, remarks FROM attendance_records
         WHERE student_id = $1 ORDER BY attendance_date DESC LIMIT 60`,
        [studentId]
      ),
      query(
        `SELECT a.*, sub.id AS submission_id, sub.status AS submission_status,
                sub.score AS submission_score, sub.feedback AS submission_feedback,
                sub.submission_text, sub.file_url AS submission_file_url, sub.submitted_at
         FROM assignments a
         LEFT JOIN assignment_submissions sub ON sub.assignment_id = a.id AND sub.student_id = $1
         WHERE a.published = true AND (a.batch_id IS NULL OR a.batch_id = $2)
         ORDER BY a.due_date ASC NULLS LAST, a.created_at DESC LIMIT 30`,
        [studentId, batchId || null]
      ),
      query(
        `SELECT d.*, COALESCE(ac.full_name, 'Faculty') AS answered_by_name
         FROM doubts d
         LEFT JOIN admin_credentials ac ON d.answered_by = ac.id
         WHERE d.student_id = $1 ORDER BY d.created_at DESC LIMIT 30`,
        [studentId]
      ),
      query(
        `SELECT f.*, COALESCE(ac.full_name, 'Faculty') AS teacher_name
         FROM student_feedback f
         LEFT JOIN admin_credentials ac ON f.teacher_id = ac.id
         WHERE f.student_id = $1 ORDER BY f.created_at DESC LIMIT 20`,
        [studentId]
      ),
      query(
        `SELECT id, title, body, category, is_read, created_at FROM notifications
         WHERE (recipient_type = 'student' AND recipient_id = $1) OR recipient_type = 'all'
         ORDER BY created_at DESC LIMIT 25`,
        [studentId]
      ),
      query(
        `SELECT resource_type, resource_id, created_at FROM saved_resources WHERE student_id = $1`,
        [studentId]
      ),
      query(
        `SELECT student_name,
                COUNT(*)::int AS tests_count,
                ROUND(AVG(COALESCE(percentage, 0))::numeric, 1)::float AS avg_percentage
         FROM test_attempts
         WHERE status = 'submitted'
         GROUP BY student_name
         ORDER BY avg_percentage DESC, tests_count DESC
         LIMIT 10`
      ),
      query(
        `SELECT id, title, body, is_pinned, created_at FROM announcements
         WHERE published = true AND audience IN ('all', 'students')
         ORDER BY is_pinned DESC, created_at DESC LIMIT 10`
      ),
      query(
        `SELECT id, title, amount_due::float, amount_paid::float, due_date, status,
                receipt_no, payment_method, paid_at, notes
         FROM fee_records
         WHERE student_id = $1
         ORDER BY due_date DESC NULLS LAST, created_at DESC LIMIT 30`,
        [studentId]
      ),
    ]);

  return {
    timetable: timetable.rows,
    attendance: attendance.rows,
    assignments: assignments.rows,
    doubts: doubts.rows,
    feedback: feedback.rows,
    notifications: notifications.rows,
    saved: saved.rows,
    leaderboard: leaderboard.rows,
    announcements: announcements.rows,
    fees: fees.rows,
  };
}

export async function toggleSavedResource(
  studentId: string,
  resourceType: 'paper' | 'material' | 'ebook',
  resourceId: string
) {
  if (!UUID_RE.test(resourceId)) throw new ApiError(400, 'Invalid resource ID');
  const existing = await query(
    `SELECT id FROM saved_resources WHERE student_id = $1 AND resource_type = $2 AND resource_id = $3`,
    [studentId, resourceType, resourceId]
  );
  if (existing.rows[0]) {
    await query(`DELETE FROM saved_resources WHERE id = $1`, [existing.rows[0].id]);
    return { saved: false };
  }
  await query(
    `INSERT INTO saved_resources (student_id, resource_type, resource_id) VALUES ($1, $2, $3)`,
    [studentId, resourceType, resourceId]
  );
  return { saved: true };
}

/* ---------- Staff / Teacher RBAC Management ---------- */

export async function getTeacherBatchIds(teacherId: string): Promise<string[]> {
  const { rows } = await query(
    `SELECT DISTINCT id FROM (
       SELECT id FROM batches WHERE teacher_id = $1
       UNION
       SELECT batch_id AS id FROM teacher_batches WHERE teacher_id = $1
     ) t`,
    [teacherId]
  );
  return rows.map((r: any) => r.id);
}

export async function listStaffAccounts() {
  const { rows } = await query(
    `SELECT c.id, c.email, c.full_name, c.role, c.permissions, c.is_active,
            c.phone, c.assigned_subjects, c.last_login_at, c.created_at,
            COALESCE(
              ARRAY(
                SELECT tb.batch_id FROM teacher_batches tb WHERE tb.teacher_id = c.id
              ), '{}'
            ) AS batch_ids
     FROM admin_credentials c
     ORDER BY c.role ASC, c.created_at DESC`
  );
  return rows;
}

export async function createStaffAccount(data: {
  email: string;
  password: string;
  full_name: string;
  role: StaffRole;
  permissions: string[];
  phone?: string;
  assigned_subjects?: string[];
  batch_ids?: string[];
}) {
  const validPerms = new Set(STAFF_PERMISSIONS.map((p) => p.key));
  const perms = (data.permissions || []).filter((p) => validPerms.has(p as any));
  const email = data.email.trim().toLowerCase();
  const pwHash = hashPassword(data.password);

  return withTransaction(async (client) => {
    const res = await client.query(
      `INSERT INTO admin_credentials (email, password_hash, full_name, role, permissions, phone, assigned_subjects, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true)
       RETURNING id, email, full_name, role, permissions, phone, assigned_subjects, is_active, created_at`,
      [
        email,
        pwHash,
        data.full_name.trim(),
        data.role,
        perms,
        (data.phone || '').trim(),
        Array.isArray(data.assigned_subjects) ? data.assigned_subjects : [],
      ]
    );
    const created = res.rows[0];
    if (Array.isArray(data.batch_ids)) {
      for (const bid of data.batch_ids) {
        if (UUID_RE.test(bid)) {
          await client.query(
            `INSERT INTO teacher_batches (teacher_id, batch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [created.id, bid]
          );
        }
      }
    }
    return created;
  });
}

export async function updateStaffAccount(
  staffId: string,
  data: {
    full_name?: string;
    role?: StaffRole;
    permissions?: string[];
    is_active?: boolean;
    phone?: string;
    assigned_subjects?: string[];
    batch_ids?: string[];
    new_password?: string;
  }
) {
  if (!UUID_RE.test(staffId)) throw new ApiError(400, 'Invalid staff ID');
  const validPerms = new Set(STAFF_PERMISSIONS.map((p) => p.key));
  const sets: string[] = [];
  const params: unknown[] = [];

  if (typeof data.full_name === 'string') {
    params.push(data.full_name.trim());
    sets.push(`full_name = $${params.length}`);
  }
  if (data.role && ['superadmin', 'teacher', 'staff'].includes(data.role)) {
    params.push(data.role);
    sets.push(`role = $${params.length}`);
  }
  if (Array.isArray(data.permissions)) {
    params.push(data.permissions.filter((p) => validPerms.has(p as any)));
    sets.push(`permissions = $${params.length}`);
  }
  if (typeof data.is_active === 'boolean') {
    params.push(data.is_active);
    sets.push(`is_active = $${params.length}`);
  }
  if (typeof data.phone === 'string') {
    params.push(data.phone.trim());
    sets.push(`phone = $${params.length}`);
  }
  if (Array.isArray(data.assigned_subjects)) {
    params.push(data.assigned_subjects);
    sets.push(`assigned_subjects = $${params.length}`);
  }
  if (typeof data.new_password === 'string' && data.new_password.length >= 8) {
    params.push(hashPassword(data.new_password));
    sets.push(`password_hash = $${params.length}`);
  }

  return withTransaction(async (client) => {
    let row = null;
    if (sets.length > 0) {
      params.push(staffId);
      const res = await client.query(
        `UPDATE admin_credentials SET ${sets.join(', ')} WHERE id = $${params.length}
         RETURNING id, email, full_name, role, permissions, phone, assigned_subjects, is_active`,
        params
      );
      row = res.rows[0];
    }
    if (Array.isArray(data.batch_ids)) {
      await client.query(`DELETE FROM teacher_batches WHERE teacher_id = $1`, [staffId]);
      for (const bid of data.batch_ids) {
        if (UUID_RE.test(bid)) {
          await client.query(
            `INSERT INTO teacher_batches (teacher_id, batch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [staffId, bid]
          );
        }
      }
    }
    if (data.is_active === false) {
      await client.query(`DELETE FROM admin_sessions WHERE admin_id = $1`, [staffId]);
    }
    return row;
  });
}

/* ---------- Safe JSON Backup Export (Superadmin only) ---------- */

export async function exportDatabaseSnapshotJson() {
  const tables = [
    'website_settings', 'hero_slides', 'courses', 'batches', 'timetable_entries',
    'faculty', 'question_papers', 'study_materials', 'ebooks', 'test_series',
    'tests', 'questions', 'achievements', 'testimonials', 'announcements',
    'faqs', 'enquiries', 'parents', 'parent_students', 'student_enrollments',
    'attendance_records', 'fee_records', 'assignments', 'assignment_submissions',
    'doubts', 'student_feedback', 'notifications',
  ];
  const snapshot: Record<string, unknown[]> = {};
  for (const t of tables) {
    const { rows } = await query(`SELECT * FROM ${t}`);
    snapshot[t] = rows;
  }
  // Export students WITHOUT password_hash
  const stuRows = await query(
    `SELECT id, email, full_name, phone, class_label, guardian_name, guardian_phone,
            roll_number, batch_id, approval_status, address, status, notes, created_at, updated_at
     FROM students`
  );
  snapshot.students = stuRows.rows;
  return {
    exported_at: new Date().toISOString(),
    tables: snapshot,
  };
}
