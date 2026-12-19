'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Headline', type: 'text', required: true },
  { key: 'badge_text', label: 'Badge Text', type: 'text' },
  { key: 'subtitle', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'image_url', label: 'Banner Image', type: 'url', accept: 'image/*', hideInTable: true },
  { key: 'cta_primary_label', label: 'Primary Button Label', type: 'text', hideInTable: true },
  { key: 'cta_primary_href', label: 'Primary Button Link', type: 'text', hideInTable: true },
  { key: 'cta_secondary_label', label: 'Secondary Button Label', type: 'text', hideInTable: true },
  { key: 'cta_secondary_href', label: 'Secondary Button Link', type: 'text', hideInTable: true },
  { key: 'sort_order', label: 'Display Order', type: 'number' },
  { key: 'is_active', label: 'Active on Homepage', type: 'boolean', defaultBool: true },
];

export default function HeroSlidesAdminPage() {
  return (
    <ResourceManager
      table="hero_slides"
      title="Homepage Hero Slider"
      fields={FIELDS}
      defaultOrder="sort_order"
      createButtonLabel="Add Slide"
    />
  );
}
