'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Ebook Title', type: 'text', required: true },
  { key: 'author', label: 'Author / Publisher', type: 'text' },
  { key: 'subject', label: 'Subject', type: 'text' },
  { key: 'category', label: 'Category', type: 'text', hideInTable: true },
  { key: 'description', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'cover_url', label: 'Cover Image', type: 'url', hideInTable: true, accept: 'image/png,image/jpeg,image/webp' },
  { key: 'pdf_url', label: 'Ebook PDF', type: 'url', hideInTable: true, accept: 'application/pdf,.pdf' },
  { key: 'preview_allowed', label: 'Preview Allowed', type: 'boolean', hideInTable: true, defaultBool: true },
  { key: 'download_allowed', label: 'Download Allowed', type: 'boolean', hideInTable: true, defaultBool: true },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminEbooksPage() {
  return (
    <ResourceManager
      table="ebooks"
      title="Ebooks"
      fields={FIELDS}
      describe={(row) => String(row.title ?? '')}
      createButtonLabel="Add Ebook"
    />
  );
}
