export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  grades: string;
  subjects: string[];
  mode: 'online' | 'offline' | 'hybrid';
  duration: string;
  syllabus: string;
  faculty_info: string;
  image_url: string | null;
  methodology: string;
  timetable: string;
  fee: string | null;
  published: boolean;
  sort_order: number;
}

export interface Faculty {
  id: string;
  name: string;
  designation: string;
  subject: string;
  qualification: string;
  experience: string;
  bio: string;
  photo_url: string | null;
  published: boolean;
  sort_order: number;
}

export interface QuestionPaper {
  id: string;
  title: string;
  class_label: string;
  subject: string;
  board: string;
  exam_year: number | null;
  paper_type: string;
  category: string;
  description: string;
  pdf_url: string;
  download_allowed: boolean;
  published: boolean;
  created_at: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  description: string;
  class_label: string;
  subject: string;
  chapter: string;
  category: string;
  resource_type: string;
  pdf_url: string;
  download_allowed: boolean;
  published: boolean;
  created_at: string;
}

export interface Ebook {
  id: string;
  title: string;
  author: string;
  description: string;
  subject: string;
  category: string;
  cover_url: string | null;
  pdf_url: string;
  preview_allowed: boolean;
  download_allowed: boolean;
  published: boolean;
}

export interface Testimonial {
  id: string;
  student_name: string;
  class_label: string;
  quote: string;
  photo_url: string | null;
  role?: 'student' | 'parent';
  rating?: number;
  published: boolean;
  sort_order: number;
}

export interface Achievement {
  id: string;
  student_name: string;
  exam_name: string;
  class_label: string;
  session_label: string;
  details: string;
  highlights: string[];
  photo_url: string | null;
  published: boolean;
  sort_order: number;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  published: boolean;
  created_at: string;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  published: boolean;
}

export interface TestSeries {
  id: string;
  title: string;
  slug: string;
  description: string;
  class_label: string;
  exam_name: string;
  published: boolean;
}

export interface Test {
  id: string;
  series_id: string | null;
  series_title?: string | null;
  series_slug?: string | null;
  title: string;
  description: string;
  class_label: string;
  subject: string;
  duration_minutes: number;
  total_marks: number;
  passing_marks: number;
  sort_order: number;
  available_from?: string | null;
  available_until?: string | null;
  question_count?: number;
  instructions: string;
  published: boolean;
}

export interface PublicQuestion {
  id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  marks: number;
}

export interface Enquiry {
  id: string;
  student_name: string;
  parent_name: string | null;
  mobile: string;
  email: string | null;
  class_interested: string;
  subject: string | null;
  preferred_mode: 'online' | 'offline';
  message: string | null;
  status: 'New' | 'Contacted' | 'Follow-up' | 'Converted' | 'Closed';
  internal_notes: string;
  source_page: string;
  created_at: string;
}

export interface AttemptStart {
  attempt_token: string;
  test: {
    id: string;
    title: string;
    duration_minutes: number;
    instructions: string;
  };
  questions: PublicQuestion[];
  deadline_at: string;
}

export interface AttemptResult {
  attempt: {
    id: string;
    score: number;
    total_marks: number;
    correct_count: number;
    wrong_count: number;
    unanswered_count: number;
    percentage: number;
    submitted_at: string;
  };
  answers: {
    question_id: string;
    chosen_option: number | null;
    is_correct: boolean;
    correct_option: number;
    explanation: string;
  }[];
}

export interface AttemptSummary {
  id: string;
  test_id: string;
  test_title: string;
  subject: string;
  class_label: string;
  status: string;
  score: number;
  total_marks: number;
  percentage: number;
  correct_count: number;
  wrong_count: number;
  unanswered_count: number;
  submitted_at: string | null;
  created_at: string;
}

export interface StudentProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  class_label: string;
  status: 'active' | 'inactive';
  guardian_name?: string;
  guardian_phone?: string;
  roll_number?: string;
  batch_id?: string | null;
  approval_status?: 'pending' | 'approved' | 'rejected';
  address?: string;
  dob?: string | null;
  notes?: string;
  created_at?: string;
}

export interface StudentEnrollment {
  id: string;
  student_id: string;
  course_id: string;
  batch_id?: string | null;
  status: 'active' | 'completed' | 'paused';
  notes: string;
  enrolled_at: string;
  course_title?: string;
  course_slug?: string;
  course_grades?: string;
  course_mode?: string;
}

export interface AuditLog {
  id: string;
  admin_id: string | null;
  admin_email: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  badge_text: string;
  cta_primary_label: string;
  cta_primary_href: string;
  cta_secondary_label: string;
  cta_secondary_href: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  stats?: Array<{ label: string; value: string; icon: React.ReactNode }>;
}

export interface Batch {
  id: string;
  course_id: string | null;
  course_title?: string;
  course_slug?: string;
  name: string;
  code: string;
  class_label: string;
  mode: 'online' | 'offline' | 'hybrid';
  start_date: string | null;
  schedule_text: string;
  capacity: number;
  teacher_id: string | null;
  teacher_name?: string;
  is_upcoming: boolean;
  status: 'active' | 'upcoming' | 'completed' | 'archived';
  created_at?: string;
  updated_at?: string;
}

export interface StaffMember {
  id: string;
  email: string;
  full_name: string;
  role: 'superadmin' | 'teacher' | 'staff';
  permissions: string[];
  is_active: boolean;
  phone: string;
  assigned_subjects: string[];
  batch_ids: string[];
  last_login_at: string | null;
  created_at: string;
}

export interface ParentProfile {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  status: 'active' | 'inactive';
}
