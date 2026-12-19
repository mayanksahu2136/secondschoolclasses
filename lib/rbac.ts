export const STAFF_PERMISSIONS = [
  { key: 'students', label: 'View Assigned Students' },
  { key: 'batches', label: 'View / Manage Batches & Timetable' },
  { key: 'attendance', label: 'Mark & View Attendance' },
  { key: 'materials', label: 'Upload Study Materials' },
  { key: 'papers', label: 'Manage PYQ Papers' },
  { key: 'ebooks', label: 'Manage Ebooks' },
  { key: 'assignments', label: 'Manage Assignments & Grading' },
  { key: 'tests', label: 'Manage Tests & Question Bank' },
  { key: 'doubts', label: 'Answer Student Doubts' },
  { key: 'feedback', label: 'Post Student / Parent Feedback' },
  { key: 'announcements', label: 'Publish Announcements' },
  { key: 'enquiries', label: 'Manage Enquiries' },
  { key: 'fees', label: 'Manage Fees & Payments' },
  { key: 'parents', label: 'Manage Parent Accounts' },
  { key: 'cms', label: 'Manage Website CMS & Slider' },
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number]['key'];
export type StaffRole = 'superadmin' | 'teacher' | 'staff';

export interface StaffSession {
  id: string;
  admin_id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  permissions: string[];
  is_active: boolean;
  expires_at: string;
}

export function hasPermission(
  session: Pick<StaffSession, 'role' | 'permissions'> | null | undefined,
  permission: StaffPermission | string
): boolean {
  if (!session) return false;
  if (session.role === 'superadmin') return true;
  return Array.isArray(session.permissions) && session.permissions.includes(permission);
}

export const TABLE_PERMISSION_MAP: Record<string, StaffPermission> = {
  courses: 'cms',
  faculty: 'cms',
  testimonials: 'cms',
  achievements: 'cms',
  faqs: 'cms',
  hero_slides: 'cms',
  website_settings: 'cms',
  announcements: 'announcements',
  question_papers: 'papers',
  study_materials: 'materials',
  ebooks: 'ebooks',
  test_series: 'tests',
  tests: 'tests',
  questions: 'tests',
  enquiries: 'enquiries',
  batches: 'batches',
  timetable_entries: 'batches',
  assignments: 'assignments',
  doubts: 'doubts',
  fee_records: 'fees',
  parents: 'parents',
};
