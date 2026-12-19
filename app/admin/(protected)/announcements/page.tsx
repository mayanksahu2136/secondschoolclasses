'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Title', type: 'text', required: true },
  { key: 'body', label: 'Announcement', type: 'textarea', hideInTable: true },
  { key: 'audience', label: 'Audience', type: 'select', options: ['all', 'students', 'parents', 'teachers'] },
  { key: 'is_pinned', label: 'Pin at Top', type: 'boolean' },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminAnnouncementsPage() {
  return (
    <ResourceManager
      table="announcements"
      title="Announcements"
      fields={FIELDS}
      describe={(row) => String(row.title ?? '')}
      createButtonLabel="Add Announcement"
    />
  );
}
