'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const FIELDS: FieldDef[] = [
  {
    key: 'image_url',
    label: 'Slide Image (7:2 / 1400×400)',
    type: 'url',
    accept: 'image/png,image/jpeg,image/webp',
    required: true,
    previewAspect: '7/2',
    thumbnail: true,
    helperText:
      'Recommended: 7:2 wide banner (3.5:1 ratio — e.g., 1400×400, 1600×456, or 1750×500 px). PNG, JPG, or WebP up to 5 MB.',
  },
  { key: 'title', label: 'Alt Text / Slide Label', type: 'text', required: true },
  { key: 'sort_order', label: 'Display Order', type: 'number' },
  { key: 'is_active', label: 'Active on Homepage', type: 'boolean', defaultBool: true },
  { key: 'badge_text', label: 'Badge Text (optional, hidden on slider)', type: 'text', hideInTable: true },
  { key: 'subtitle', label: 'Description (optional, hidden on slider)', type: 'textarea', hideInTable: true },
  { key: 'cta_primary_label', label: 'Primary Button Label (optional, hidden on slider)', type: 'text', hideInTable: true },
  { key: 'cta_primary_href', label: 'Primary Button Link (optional, hidden on slider)', type: 'text', hideInTable: true },
  { key: 'cta_secondary_label', label: 'Secondary Button Label (optional, hidden on slider)', type: 'text', hideInTable: true },
  { key: 'cta_secondary_href', label: 'Secondary Button Link (optional, hidden on slider)', type: 'text', hideInTable: true },
];

export default function HeroSlidesAdminPage() {
  return (
    <ResourceManager
      table="hero_slides"
      title="Homepage Hero Slider"
      description={
        <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs text-foreground">
          <span className="font-bold text-primary">Image-Only Slider · 7:2 Banner Ratio (3.5:1)</span>
          <span className="text-muted-foreground">
            Full-width Courses banner size (e.g. 1400×400 or 1600×456 px). No text is overlaid; scales proportionally on mobile.
          </span>
        </div>
      }
      fields={FIELDS}
      defaultOrder="sort_order"
      createButtonLabel="Add Slide"
    />
  );
}
