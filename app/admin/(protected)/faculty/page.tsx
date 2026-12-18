'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'name', label: 'Teacher Name', type: 'text', required: true },
  { key: 'designation', label: 'Designation', type: 'text', hideInTable: true },
  { key: 'subject', label: 'Subject', type: 'text' },
  { key: 'qualification', label: 'Qualification', type: 'text' },
  { key: 'experience', label: 'Experience', type: 'text', hideInTable: true },
  { key: 'bio', label: 'Short Biography', type: 'textarea', hideInTable: true },
  { key: 'photo_url', label: 'Photograph', type: 'url', hideInTable: true, accept: 'image/png,image/jpeg,image/webp' },
  { key: 'sort_order', label: 'Sort Order', type: 'number', hideInTable: true },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminFacultyPage() {
  return (
    <ResourceManager
      table="faculty"
      title="Faculty"
      fields={FIELDS}
      defaultOrder="sort_order"
      describe={(row) => String(row.name ?? '')}
      createButtonLabel="Add Faculty"
    />
  );
}
