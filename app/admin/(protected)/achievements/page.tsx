'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'student_name', label: 'Student Name', type: 'text', required: true },
  { key: 'exam_name', label: 'Examination', type: 'text' },
  { key: 'score_label', label: 'Score / Rank Badge (e.g. 98.4%)', type: 'text' },
  { key: 'class_label', label: 'Class', type: 'text' },
  { key: 'session_label', label: 'Session', type: 'text' },
  { key: 'is_topper', label: 'Feature as Topper', type: 'boolean' },
  { key: 'details', label: 'Achievement Details', type: 'textarea', hideInTable: true },
  { key: 'highlights', label: 'Highlights', type: 'list', hideInTable: true },
  { key: 'photo_url', label: 'Photo URL', type: 'url', hideInTable: true },
  { key: 'sort_order', label: 'Sort Order', type: 'number', hideInTable: true },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminAchievementsPage() {
  return (
    <ResourceManager
      table="achievements"
      title="Results & Achievements"
      fields={FIELDS}
      defaultOrder="sort_order"
      describe={(row) => `${row.student_name ?? ''} — ${row.exam_name ?? ''}`}
      createButtonLabel="Add Achievement"
    />
  );
}
