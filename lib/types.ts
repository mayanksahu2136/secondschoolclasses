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
  notes?: string;
  created_at?: string;
}

export interface StudentEnrollment {
  id: string;
  student_id: string;
  course_id: string;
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
