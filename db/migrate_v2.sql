-- Additive, non-destructive PostgreSQL schema upgrade for SSC
-- Preserves all existing records and never drops or overwrites live data.

ALTER TABLE students ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS class_label text NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';
ALTER TABLE students ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'students_status_check'
  ) THEN
    ALTER TABLE students ADD CONSTRAINT students_status_check CHECK (status IN ('active','inactive'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS student_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','paused')),
  notes text NOT NULL DEFAULT '',
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_student ON student_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON student_enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(status, created_at DESC);

ALTER TABLE courses ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS duration text NOT NULL DEFAULT '';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS syllabus text NOT NULL DEFAULT '';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS faculty_info text NOT NULL DEFAULT '';

ALTER TABLE faculty ADD COLUMN IF NOT EXISTS designation text NOT NULL DEFAULT '';

ALTER TABLE question_papers ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '';
ALTER TABLE question_papers ADD COLUMN IF NOT EXISTS download_allowed boolean NOT NULL DEFAULT true;

ALTER TABLE study_materials ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '';
ALTER TABLE study_materials ADD COLUMN IF NOT EXISTS download_allowed boolean NOT NULL DEFAULT true;

ALTER TABLE ebooks ADD COLUMN IF NOT EXISTS download_allowed boolean NOT NULL DEFAULT true;

ALTER TABLE tests ADD COLUMN IF NOT EXISTS passing_marks numeric NOT NULL DEFAULT 0;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS available_from timestamptz;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS available_until timestamptz;

CREATE INDEX IF NOT EXISTS idx_tests_sort ON tests(series_id, sort_order ASC, created_at DESC);

INSERT INTO website_settings (key, value) VALUES
  ('hero_badge', 'Admissions Open - Limited Seats'),
  ('hero_primary_cta', 'Explore Our Classes'),
  ('hero_secondary_cta', 'Enquire Now'),
  ('hero_secondary_image', 'https://images.pexels.com/photos/5212340/pexels-photo-5212340.jpeg?auto=compress&cs=tinysrgb&w=1200'),
  ('about_home_title', 'A second place where students are truly taught'),
  ('about_home_image', 'https://images.pexels.com/photos/7396377/pexels-photo-7396377.jpeg?auto=compress&cs=tinysrgb&w=1200'),
  ('about_page_title', 'The academy behind the results'),
  ('about_page_subtitle', 'Second School Classes exists to give every school student a second place where they are truly taught - patiently, personally and thoroughly.'),
  ('about_page_image', 'https://images.pexels.com/photos/35745592/pexels-photo-35745592.jpeg?auto=compress&cs=tinysrgb&w=1200'),
  ('classes_eyebrow', 'Our Classes'),
  ('classes_title', 'Programmes for every stage of school'),
  ('classes_subtitle', 'Structured coaching across grades and subjects - in classroom, online and hybrid modes.'),
  ('why_us_eyebrow', 'Why Choose Us?'),
  ('why_us_title', 'Built around how students actually learn'),
  ('resources_eyebrow', 'Learning Resources'),
  ('resources_title', 'Everything a student needs, in one place'),
  ('achievements_subtitle', 'Celebrating student progress and academic milestones.'),
  ('faculty_subtitle', 'Experienced educators dedicated to building strong fundamentals and student confidence.'),
  ('testimonials_subtitle', 'What students and parents say about learning with Second School Classes.'),
  ('cta_title', 'Start Your Learning Journey Today.'),
  ('cta_subtitle', 'Talk to our counsellors, visit a class, or simply ask us how we can help.'),
  ('privacy_policy_content', E'1. Information We Collect\nWhen you submit an enquiry or create a student account, we collect the details you provide: name, parent/guardian name, mobile number, email address, class of interest and your message. We also collect basic technical data needed to run the website securely.\n\n2. How We Use It\nWe use your information only to respond to enquiries, manage admissions, deliver classes and learning resources, and communicate important updates. We do not sell your personal information to third parties.\n\n3. Storage & Security\nData is stored on secure PostgreSQL infrastructure with hashed passwords and server-validated sessions. Access is limited to authorised staff, and administrative actions are logged.\n\n4. Your Rights\nYou may request access to, correction of, or deletion of your personal information by contacting us using the details on the Contact page.\n\n5. Contact\nFor privacy questions, use the contact details listed on our Contact page.'),
  ('terms_content', E'1. Use of the Website\nBy using this website, you agree to use it lawfully and respectfully. Student accounts are personal and must not be shared. Test attempts are monitored and limited.\n\n2. Learning Resources\nQuestion papers, study material and ebooks are provided for personal educational use. Redistribution or commercial use of downloaded content is not permitted. Only content the academy owns or has permission to distribute is published.\n\n3. Enrolment & Fees\nAdmission is confirmed only after formal enrolment with the academy. Fee details shared on this website are indicative until confirmed in writing.\n\n4. Content Accuracy\nWe work to keep information current, but course availability, timings and schedules may change. Contact the academy for the latest details.\n\n5. Contact\nQuestions about these terms may be sent via the Contact page.')
ON CONFLICT (key) DO NOTHING;
