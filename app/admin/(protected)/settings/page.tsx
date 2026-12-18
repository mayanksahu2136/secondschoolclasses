'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Loader2, Save, ShieldCheck, Upload } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { adminCrud, adminUpsertSettings, adminUploadFile } from '@/lib/admin-crud';
import { getAdminToken } from '@/lib/admin-auth';
import { toast } from 'sonner';

type SettingField = { key: string; label: string; long?: boolean; isImage?: boolean; rows?: number };

const GROUPS: { title: string; fields: SettingField[] }[] = [
  {
    title: 'Hero & Identity',
    fields: [
      { key: 'site_name', label: 'Site Name' },
      { key: 'site_tagline', label: 'Tagline' },
      { key: 'hero_badge', label: 'Hero Top Badge' },
      { key: 'hero_headline', label: 'Hero Headline' },
      { key: 'hero_primary_cta', label: 'Hero Primary Button Label' },
      { key: 'hero_secondary_cta', label: 'Hero Secondary Button Label' },
      { key: 'hero_subtext', label: 'Hero Supporting Text', long: true },
      { key: 'hero_image', label: 'Hero Background Image', isImage: true },
      { key: 'hero_secondary_image', label: 'Hero Classroom Feature Image', isImage: true },
    ],
  },
  {
    title: 'Homepage Section Headings & CTA',
    fields: [
      { key: 'classes_eyebrow', label: 'Classes Eyebrow' },
      { key: 'classes_title', label: 'Classes Section Title' },
      { key: 'classes_subtitle', label: 'Classes Subtitle', long: true },
      { key: 'why_us_eyebrow', label: 'Why Choose Us Eyebrow' },
      { key: 'why_us_title', label: 'Why Choose Us Title' },
      { key: 'resources_eyebrow', label: 'Resources Eyebrow' },
      { key: 'resources_title', label: 'Resources Section Title' },
      { key: 'achievements_subtitle', label: 'Achievements Subtitle', long: true },
      { key: 'faculty_subtitle', label: 'Faculty Subtitle', long: true },
      { key: 'testimonials_subtitle', label: 'Testimonials Subtitle', long: true },
      { key: 'cta_title', label: 'Bottom CTA Heading' },
      { key: 'cta_subtitle', label: 'Bottom CTA Subtext', long: true },
    ],
  },
  {
    title: 'About Us Content & Images',
    fields: [
      { key: 'about_home_title', label: 'Homepage About Heading' },
      { key: 'about_home_image', label: 'Homepage About Image', isImage: true },
      { key: 'about_page_title', label: 'About Page Heading' },
      { key: 'about_page_image', label: 'About Page Image', isImage: true },
      { key: 'about_page_subtitle', label: 'About Page Subtitle', long: true },
      { key: 'about_intro', label: 'Introduction', long: true },
      { key: 'about_history', label: 'Academy History', long: true },
      { key: 'about_philosophy', label: 'Teaching Philosophy', long: true },
      { key: 'about_mission', label: 'Mission', long: true },
      { key: 'about_vision', label: 'Vision', long: true },
    ],
  },
  {
    title: 'Statistics',
    fields: [
      { key: 'stat_students', label: 'Students Taught' },
      { key: 'stat_faculty', label: 'Faculty Count' },
      { key: 'stat_courses', label: 'Courses Available' },
      { key: 'stat_years', label: 'Years of Experience' },
      { key: 'stats_note', label: 'Statistics Note', long: true },
    ],
  },
  {
    title: 'Contact, Social & Footer',
    fields: [
      { key: 'contact_phone', label: 'Phone' },
      { key: 'contact_email', label: 'Email' },
      { key: 'contact_address', label: 'Address', long: true },
      { key: 'contact_hours', label: 'Working Hours', long: true },
      { key: 'contact_map_query', label: 'Google Maps Location Query' },
      { key: 'social_instagram', label: 'Instagram URL' },
      { key: 'social_facebook', label: 'Facebook URL' },
      { key: 'social_youtube', label: 'YouTube URL' },
      { key: 'social_whatsapp', label: 'WhatsApp URL' },
      { key: 'footer_about', label: 'Footer Short Description', long: true },
    ],
  },
  {
    title: 'Legal Pages',
    fields: [
      { key: 'privacy_policy_content', label: 'Privacy Policy Content', long: true, rows: 7 },
      { key: 'terms_content', label: 'Terms & Conditions Content', long: true, rows: 7 },
    ],
  },
];

export default function AdminSettingsPage() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const [adminEmail, setAdminEmail] = useState('');
  const [lastLogin, setLastLogin] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    Promise.all([
      adminCrud<{ key: string; value: string }>({
        operation: 'select',
        table: 'website_settings',
        data: { orderBy: 'key', ascending: true },
      }),
      fetch('/api/admin-account', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'get-email', token: token || undefined }),
      }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([rows, adminInfo]) => {
        const map: Record<string, string> = {};
        for (const r of rows) map[r.key] = r.value;
        setValues(map);
        if (adminInfo?.email) {
          setAdminEmail(adminInfo.email);
          setLastLogin(adminInfo.last_login_at || null);
        }
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const handleImageUpload = async (key: string, file: File) => {
    setUploadingKey(key);
    try {
      const res = await adminUploadFile(file, 'site');
      setValues((prev) => ({ ...prev, [key]: res.url }));
      toast.success('Image uploaded — click Save All to publish');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await adminUpsertSettings(values);
      toast.success('Website content saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    const token = getAdminToken();
    setPwSaving(true);
    try {
      const res = await fetch('/api/admin-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'change-password',
          token: token || undefined,
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'Could not update password');
      toast.success('Admin password updated');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Password update failed');
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold">Website Content &amp; Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage all text, images, contact details, legal pages, and admin security from here.
          </p>
        </div>
        <Button onClick={save} disabled={saving || !!uploadingKey}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save All
        </Button>
      </div>

      <div className="mt-6 space-y-6">
        {GROUPS.map((group) => (
          <Card key={group.title}>
            <CardContent className="pt-6">
              <h2 className="text-[15px] font-extrabold text-primary">{group.title}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {group.fields.map((f) => (
                  <div key={f.key} className={f.long || f.isImage ? 'sm:col-span-2' : ''}>
                    <Label htmlFor={`s-${f.key}`}>{f.label}</Label>
                    {f.long ? (
                      <Textarea
                        id={`s-${f.key}`}
                        rows={f.rows || 3}
                        value={values[f.key] ?? ''}
                        onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                        className="mt-1.5"
                      />
                    ) : f.isImage ? (
                      <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                        <Input
                          id={`s-${f.key}`}
                          value={values[f.key] ?? ''}
                          onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                          className="flex-1"
                        />
                        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-xs font-bold hover:bg-muted">
                          {uploadingKey === f.key ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          Upload Image
                          <input
                            type="file"
                            className="hidden"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void handleImageUpload(f.key, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    ) : (
                      <Input
                        id={`s-${f.key}`}
                        value={values[f.key] ?? ''}
                        onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                        className="mt-1.5"
                      />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardContent className="pt-6">
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-primary">
              <ShieldCheck className="h-4 w-4" /> Admin Account Security
            </h2>
            {adminEmail && (
              <p className="mt-1 text-xs text-muted-foreground">
                Signed in as <span className="font-semibold text-foreground">{adminEmail}</span>
                {lastLogin ? ` · Last login: ${new Date(lastLogin).toLocaleString('en-IN')}` : ''}
              </p>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="admin-curr-pw">Current Password</Label>
                <Input
                  id="admin-curr-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="admin-new-pw">New Password</Label>
                <Input
                  id="admin-new-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5"
                />
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={changePassword}
              disabled={pwSaving}
              className="mt-4"
            >
              {pwSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              Update Admin Password
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
