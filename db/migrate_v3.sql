-- Second School Classes (SSC) — Additive Production Migration v3
-- Non-destructive: preserves ALL existing rows, tables, sessions, and audit logs.

-- 1. Extend admin_credentials for Superadmin + Teacher + Staff RBAC
ALTER TABLE admin_credentials ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT 'Administrator';
ALTER TABLE admin_credentials ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'superadmin';
ALTER TABLE admin_credentials ADD COLUMN IF NOT EXISTS permissions text[] NOT NULL DEFAULT '{}';
ALTER TABLE admin_credentials ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE admin_credentials ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE admin_credentials ADD COLUMN IF NOT EXISTS assigned_subjects text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'admin_credentials_role_check') THEN
    ALTER TABLE admin_credentials ADD CONSTRAINT admin_credentials_role_check
      CHECK (role IN ('superadmin','teacher','staff'));
  END IF;
END $$;

-- 2. Extend students for Mobile OTP + Guardian linking + Admission approval
ALTER TABLE students ADD COLUMN IF NOT EXISTS guardian_name text NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS guardian_phone text NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS roll_number text NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS batch_id uuid;
ALTER TABLE students ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'approved';
ALTER TABLE students ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS dob date;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'students_approval_status_check') THEN
    ALTER TABLE students ADD CONSTRAINT students_approval_status_check
      CHECK (approval_status IN ('pending','approved','rejected'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_students_phone ON students(phone);
CREATE INDEX IF NOT EXISTS idx_students_guardian_phone ON students(guardian_phone);
CREATE INDEX IF NOT EXISTS idx_students_approval ON students(approval_status, status);

-- 3. Extend content tables for richer homepage showcase
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'student';
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS rating smallint NOT NULL DEFAULT 5;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'testimonials_role_check') THEN
    ALTER TABLE testimonials ADD CONSTRAINT testimonials_role_check
      CHECK (role IN ('student','parent'));
  END IF;
END $$;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS score_label text NOT NULL DEFAULT '';
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS is_topper boolean NOT NULL DEFAULT false;

ALTER TABLE announcements ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'all';
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'announcements_audience_check') THEN
    ALTER TABLE announcements ADD CONSTRAINT announcements_audience_check
      CHECK (audience IN ('all','students','parents','teachers'));
  END IF;
END $$;

ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS batch_id uuid;

-- 4. Hero Slider (Superadmin-managed homepage slides)
CREATE TABLE IF NOT EXISTS hero_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  badge_text text NOT NULL DEFAULT '',
  cta_primary_label text NOT NULL DEFAULT 'Explore Courses',
  cta_primary_href text NOT NULL DEFAULT '/classes',
  cta_secondary_label text NOT NULL DEFAULT 'Enquire Now',
  cta_secondary_href text NOT NULL DEFAULT '/contact?enquiry=true',
  image_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hero_slides_active ON hero_slides(is_active, sort_order ASC);

-- 5. Parents & Multi-Child Links & Sessions
CREATE TABLE IF NOT EXISTS parents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL DEFAULT 'Parent / Guardian',
  phone text NOT NULL UNIQUE,
  email text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS parent_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  relationship text NOT NULL DEFAULT 'Guardian',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (parent_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_parent_students_parent ON parent_students(parent_id);
CREATE INDEX IF NOT EXISTS idx_parent_students_student ON parent_students(student_id);

CREATE TABLE IF NOT EXISTS parent_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_parent_sessions_token ON parent_sessions(token);
CREATE INDEX IF NOT EXISTS idx_parent_sessions_expires ON parent_sessions(expires_at);

-- 6. Hardened Mobile OTP Verification Records (NEVER stores plaintext OTP)
CREATE TABLE IF NOT EXISTS otp_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  portal text NOT NULL CHECK (portal IN ('student','parent')),
  otp_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  expires_at timestamptz NOT NULL,
  resend_after timestamptz NOT NULL,
  used_at timestamptz,
  ip_address text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_otp_lookup ON otp_verifications(phone, portal, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_ip ON otp_verifications(ip_address, created_at DESC);

-- 7. Batches, Teacher Allocations & Timetables
CREATE TABLE IF NOT EXISTS batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES courses(id) ON DELETE SET NULL,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  class_label text NOT NULL DEFAULT '',
  mode text NOT NULL DEFAULT 'offline' CHECK (mode IN ('online','offline','hybrid')),
  start_date date,
  schedule_text text NOT NULL DEFAULT '',
  capacity integer NOT NULL DEFAULT 40,
  teacher_id uuid REFERENCES admin_credentials(id) ON DELETE SET NULL,
  is_upcoming boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','upcoming','completed','archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_batches_status ON batches(status, is_upcoming, start_date);

CREATE TABLE IF NOT EXISTS teacher_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES admin_credentials(id) ON DELETE CASCADE,
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, batch_id)
);

CREATE TABLE IF NOT EXISTS timetable_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  subject text NOT NULL,
  teacher_id uuid REFERENCES admin_credentials(id) ON DELETE SET NULL,
  day_of_week text NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
  start_time text NOT NULL,
  end_time text NOT NULL,
  room_or_link text NOT NULL DEFAULT '',
  mode text NOT NULL DEFAULT 'offline' CHECK (mode IN ('online','offline','hybrid')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_timetable_batch ON timetable_entries(batch_id, day_of_week);

-- Add FK on students.batch_id safely if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'students_batch_id_fkey') THEN
    ALTER TABLE students ADD CONSTRAINT students_batch_id_fkey
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 8. Attendance Records
CREATE TABLE IF NOT EXISTS attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  attendance_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('present','absent','late','excused')),
  marked_by uuid REFERENCES admin_credentials(id) ON DELETE SET NULL,
  remarks text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, batch_id, attendance_date)
);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance_records(student_id, attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_batch_date ON attendance_records(batch_id, attendance_date DESC);

-- 9. Fees & Payment Records
CREATE TABLE IF NOT EXISTS fee_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  title text NOT NULL,
  amount_due numeric NOT NULL DEFAULT 0 CHECK (amount_due >= 0),
  amount_paid numeric NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  due_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','partial','paid','overdue')),
  receipt_no text NOT NULL DEFAULT '',
  payment_method text NOT NULL DEFAULT '',
  paid_at timestamptz,
  notes text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES admin_credentials(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fees_student ON fee_records(student_id, status);

-- 10. Assignments & Submissions
CREATE TABLE IF NOT EXISTS assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  subject text NOT NULL DEFAULT '',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  attachment_url text NOT NULL DEFAULT '',
  due_date date,
  max_marks numeric NOT NULL DEFAULT 10,
  created_by uuid REFERENCES admin_credentials(id) ON DELETE SET NULL,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_assignments_batch ON assignments(batch_id, due_date DESC);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  submission_text text NOT NULL DEFAULT '',
  file_url text NOT NULL DEFAULT '',
  score numeric,
  feedback text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','reviewed','resubmit')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, student_id)
);

-- 11. Doubts, Teacher Feedback, Notifications & Saved Resources
CREATE TABLE IF NOT EXISTS doubts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  subject text NOT NULL DEFAULT '',
  title text NOT NULL,
  question text NOT NULL,
  answer text NOT NULL DEFAULT '',
  answered_by uuid REFERENCES admin_credentials(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_doubts_student ON doubts(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doubts_status ON doubts(status, created_at DESC);

CREATE TABLE IF NOT EXISTS student_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES admin_credentials(id) ON DELETE SET NULL,
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'academic' CHECK (category IN ('academic','behaviour','attendance','appreciation','reminder')),
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_feedback_student ON student_feedback(student_id, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_type text NOT NULL CHECK (recipient_type IN ('student','parent','teacher','all')),
  recipient_id uuid,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'general',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_target ON notifications(recipient_type, recipient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS saved_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  resource_type text NOT NULL CHECK (resource_type IN ('paper','material','ebook')),
  resource_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, resource_type, resource_id)
);

-- 12. Ensure touch_updated_at triggers on new mutable tables
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'hero_slides','parents','batches','fee_records','assignments'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_touch_%s ON %I', t, t);
    EXECUTE format('CREATE TRIGGER trg_touch_%s BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION touch_updated_at()', t, t);
  END LOOP;
END $$;

-- 13. Seed starter hero slides ONLY if hero_slides is completely empty
INSERT INTO hero_slides (title, subtitle, badge_text, cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href, image_url, sort_order, is_active)
SELECT * FROM (VALUES
  (
    'Building Toppers Through Concept Clarity & Mentorship',
    'Structured offline & online coaching for Class 6–12 with small batches, weekly mock tests, and dedicated parent progress tracking.',
    'Admissions Open · 2026–27 Session',
    'Explore Courses',
    '/classes',
    'Enquire Now',
    '/contact?enquiry=true',
    'https://images.pexels.com/photos/8617941/pexels-photo-8617941.jpeg?auto=compress&cs=tinysrgb&w=1600',
    1,
    true
  ),
  (
    'Board Excellence & Foundation Test Series',
    'Attempt timed chapter-wise and full-syllabus mock exams with instant server-evaluated scorecards, negative marking, and rank analytics.',
    'Weekly Mock Tests · CBSE & State Boards',
    'Explore Test Series',
    '/test-series',
    'Apply for Admission',
    '/register',
    'https://images.pexels.com/photos/5212340/pexels-photo-5212340.jpeg?auto=compress&cs=tinysrgb&w=1600',
    2,
    true
  ),
  (
    'Complete Study Library & Transparent Parent Connect',
    'Access curated notes, previous year papers, ebooks, live attendance updates, and regular teacher feedback — all in one modern platform.',
    'Student & Parent Portals',
    'Free Study Material',
    '/study-material',
    'Parent Login',
    '/parent/login',
    'https://images.pexels.com/photos/7396377/pexels-photo-7396377.jpeg?auto=compress&cs=tinysrgb&w=1600',
    3,
    true
  )
) AS s(title, subtitle, badge_text, cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href, image_url, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM hero_slides);
