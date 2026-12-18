'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Paper Title', type: 'text', required: true },
  { key: 'class_label', label: 'Class', type: 'text' },
  { key: 'subject', label: 'Subject', type: 'text' },
  { key: 'board', label: 'Board', type: 'text', hideInTable: true },
  { key: 'exam_year', label: 'Exam Year', type: 'number' },
  { key: 'paper_type', label: 'Paper Type', type: 'text', hideInTable: true },
  { key: 'category', label: 'Category', type: 'text', hideInTable: true },
  { key: 'description', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'pdf_url', label: 'Paper PDF', type: 'url', hideInTable: true, accept: 'application/pdf,.pdf' },
  { key: 'download_allowed', label: 'Download Allowed', type: 'boolean', hideInTable: true, defaultBool: true },
  { key: 'published', label: 'Published', type: 'boolean', hideInTable: true, defaultBool: true },
];

export default function AdminPapersPage() {
  return (
    <ResourceManager
      table="question_papers"
      title="Previous Year Papers"
      fields={FIELDS}
      defaultOrder="exam_year"
      describe={(row) => String(row.title ?? '')}
      createButtonLabel="Add Paper"
    />
  );
}
