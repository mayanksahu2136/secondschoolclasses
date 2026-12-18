'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'question', label: 'Question', type: 'text', required: true },
  { key: 'answer', label: 'Answer', type: 'textarea', hideInTable: true },
  { key: 'sort_order', label: 'Sort Order', type: 'number', hideInTable: true },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminFaqsPage() {
  return (
    <ResourceManager
      table="faqs"
      title="FAQs"
      fields={FIELDS}
      defaultOrder="sort_order"
      describe={(row) => String(row.question ?? '')}
      createButtonLabel="Add FAQ"
    />
  );
}
