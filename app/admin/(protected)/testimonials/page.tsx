'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'student_name', label: 'Display Name', type: 'text', required: true },
  { key: 'role', label: 'Role', type: 'select', options: ['student', 'parent'] },
  { key: 'class_label', label: 'Class', type: 'text' },
  { key: 'rating', label: 'Rating (1-5)', type: 'number', hideInTable: true },
  { key: 'quote', label: 'Testimonial', type: 'textarea', hideInTable: true },
  { key: 'photo_url', label: 'Photo URL', type: 'url', hideInTable: true },
  { key: 'sort_order', label: 'Sort Order', type: 'number', hideInTable: true },
  { key: 'published', label: 'Published', type: 'boolean' },
];

export default function AdminTestimonialsPage() {
  return (
    <ResourceManager
      table="testimonials"
      title="Testimonials"
      fields={FIELDS}
      defaultOrder="sort_order"
      describe={(row) => String(row.student_name ?? '')}
      createButtonLabel="Add Testimonial"
    />
  );
}
