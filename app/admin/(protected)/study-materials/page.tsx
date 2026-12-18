'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Material Title', type: 'text', required: true },
  { key: 'class_label', label: 'Class', type: 'text' },
  { key: 'subject', label: 'Subject', type: 'text' },
  { key: 'chapter', label: 'Chapter', type: 'text', hideInTable: true },
  { key: 'category', label: 'Category', type: 'text', hideInTable: true },
  { key: 'resource_type', label: 'Resource Type', type: 'text', hideInTable: true },
  { key: 'description', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'pdf_url', label: 'Study Material PDF', type: 'url', hideInTable: true, accept: 'application/pdf,.pdf' },
  { key: 'download_allowed', label: 'Download Allowed', type: 'boolean', hideInTable: true, defaultBool: true },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminMaterialsPage() {
  return (
    <ResourceManager
      table="study_materials"
      title="Study Material"
      fields={FIELDS}
      describe={(row) => String(row.title ?? '')}
      createButtonLabel="Add Material"
    />
  );
}
