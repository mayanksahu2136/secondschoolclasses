'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Course Title', type: 'text', required: true },
  { key: 'slug', label: 'URL Slug', type: 'text', required: true, hideInTable: true },
  { key: 'category', label: 'Category', type: 'text', hideInTable: true },
  { key: 'grades', label: 'Classes / Grades', type: 'text' },
  { key: 'mode', label: 'Mode', type: 'select', options: ['offline', 'online', 'hybrid'] },
  { key: 'duration', label: 'Duration', type: 'text', hideInTable: true },
  { key: 'subjects', label: 'Subjects', type: 'list', hideInTable: true },
  { key: 'description', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'syllabus', label: 'Syllabus / Modules', type: 'textarea', hideInTable: true },
  { key: 'methodology', label: 'Teaching Methodology', type: 'textarea', hideInTable: true },
  { key: 'timetable', label: 'Timetable / Schedule', type: 'text', hideInTable: true },
  { key: 'faculty_info', label: 'Assigned Faculty', type: 'text', hideInTable: true },
  { key: 'fee', label: 'Fee (text)', type: 'text', hideInTable: true },
  { key: 'image_url', label: 'Course Image', type: 'url', hideInTable: true, accept: 'image/png,image/jpeg,image/webp', previewAspect: '16/9', helperText: 'Recommended: 16:9 image (PNG, JPG, or WebP up to 5 MB).' },
  { key: 'sort_order', label: 'Sort Order', type: 'number', hideInTable: true },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminCoursesPage() {
  return (
    <ResourceManager
      table="courses"
      title="Classes / Courses"
      fields={FIELDS}
      defaultOrder="sort_order"
      describe={(row) => String(row.title ?? '')}
      createButtonLabel="Add Course"
    />
  );
}
