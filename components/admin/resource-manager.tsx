'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Pencil, Trash2, Search, Upload } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { adminCrud, adminUploadFile } from '@/lib/admin-crud';
import { toast } from 'sonner';

export interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'boolean' | 'select' | 'list' | 'url';
  options?: string[];
  hideInTable?: boolean;
  required?: boolean;
  defaultBool?: boolean;
  accept?: string;
  helperText?: string;
  previewAspect?: '16/9' | '7/2' | '4/3' | '1/1' | '3/4';
  thumbnail?: boolean;
}

const PREVIEW_ASPECT_CLASS: Record<'16/9' | '7/2' | '4/3' | '1/1' | '3/4', string> = {
  '16/9': 'aspect-[16/9]',
  '7/2': 'aspect-[7/2]',
  '4/3': 'aspect-[4/3]',
  '1/1': 'aspect-square',
  '3/4': 'aspect-[3/4]',
};

const FOLDER_BY_TABLE: Record<string, string> = {
  courses: 'courses',
  faculty: 'faculty',
  question_papers: 'papers',
  study_materials: 'materials',
  ebooks: 'ebooks',
  achievements: 'achievements',
  testimonials: 'testimonials',
  hero_slides: 'slider',
  assignments: 'assignments',
};

/**
 * Generic admin resource manager: drives content modules (courses,
 * faculty, papers, materials, ebooks, testimonials, achievements,
 * announcements, FAQs) with integrated file upload support.
 */
export function ResourceManager({
  table,
  title,
  description,
  fields,
  defaultOrder = 'created_at',
  describe,
  createButtonLabel = 'Add New',
}: {
  table: string;
  title: string;
  description?: React.ReactNode;
  fields: FieldDef[];
  defaultOrder?: string;
  describe?: (row: any) => string;
  createButtonLabel?: string;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<any | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [brokenPreviews, setBrokenPreviews] = useState<Record<string, boolean>>({});

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminCrud({
        operation: 'select',
        table,
        data: { orderBy: defaultOrder, ascending: true },
      });
      setRows(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table]);

  const handleUpload = async (fieldKey: string, file: File) => {
    setUploadingKey(fieldKey);
    try {
      const folder = FOLDER_BY_TABLE[table] || 'general';
      const result = await adminUploadFile(file, folder);
      setEditing((prev: any) => (prev ? { ...prev, [fieldKey]: result.url } : prev));
      setBrokenPreviews((prev) => ({ ...prev, [fieldKey]: false }));
      toast.success('File uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const save = async () => {
    if (!editing) return;
    for (const f of fields) {
      if (f.required && !String(editing[f.key] ?? '').trim()) {
        toast.error(`${f.label} is required`);
        return;
      }
    }
    setSaving(true);
    try {
      const payload = { ...editing };
      delete payload.created_at;
      delete payload.updated_at;
      if (isNew) {
        await adminCrud({ operation: 'insert', table, data: payload });
        toast.success('Created successfully');
      } else {
        await adminCrud({ operation: 'update', table, id: editing.id, data: payload });
        toast.success('Saved successfully');
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this record? This cannot be undone.')) return;
    try {
      await adminCrud({ operation: 'delete', table, id });
      toast.success('Deleted');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const filtered = rows.filter((r) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return fields.some((f) => String(r[f.key] ?? '').toLowerCase().includes(q));
  });

  const tableFields = fields.filter((f) => !f.hideInTable).slice(0, 4);

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm text-muted-foreground">{rows.length} record(s)</p>
          {description && <div className="mt-2">{description}</div>}
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search…"
              className="w-full pl-9 sm:w-48"
            />
          </div>
          <Button
            onClick={() => {
              const blank: any = {};
              for (const f of fields) {
                if (f.type === 'boolean') blank[f.key] = f.defaultBool ?? true;
                else if (f.type === 'list') blank[f.key] = [];
                else if (f.type === 'number') blank[f.key] = f.key === 'sort_order' ? rows.length + 1 : '';
                else if (f.type === 'select') blank[f.key] = f.options?.[0] ?? '';
                else blank[f.key] = '';
              }
              setEditing(blank);
              setBrokenPreviews({});
              setIsNew(true);
            }}
          >
            <Plus className="h-4 w-4" /> {createButtonLabel}
          </Button>
        </div>
      </div>

      <Card className="mt-5">
        <CardContent className="pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">No records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {tableFields.map((f) => (
                      <TableHead key={f.key}>{f.label}</TableHead>
                    ))}
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((row) => (
                    <TableRow key={row.id}>
                      {tableFields.map((f, colIdx) => (
                        <TableCell key={f.key} className="max-w-[260px]">
                          {f.thumbnail && row[f.key] ? (
                            <div
                              className={`relative overflow-hidden rounded-md border bg-slate-950 ${
                                f.previewAspect === '7/2' ? 'w-36' : 'w-24'
                              } ${
                                f.previewAspect ? PREVIEW_ASPECT_CLASS[f.previewAspect] : 'aspect-[16/9]'
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={String(row[f.key])}
                                alt={String(row.title || f.label)}
                                className="h-full w-full object-cover object-center"
                                loading="lazy"
                              />
                            </div>
                          ) : f.key === 'published' ? (
                            <Badge variant={row.published ? 'default' : 'secondary'}>
                              {row.published ? 'Published' : 'Draft'}
                            </Badge>
                          ) : f.type === 'boolean' ? (
                            <Badge variant={row[f.key] ? 'default' : 'secondary'}>
                              {row[f.key] ? 'Yes' : 'No'}
                            </Badge>
                          ) : Array.isArray(row[f.key]) ? (
                            row[f.key].slice(0, 2).join(', ') + (row[f.key].length > 2 ? '…' : '')
                          ) : (
                            <span className="line-clamp-1">
                              {colIdx === 0 && describe
                                ? describe(row)
                                : row[f.key] !== null && row[f.key] !== undefined && row[f.key] !== ''
                                  ? String(row[f.key])
                                  : '—'}
                            </span>
                          )}
                        </TableCell>
                      ))}
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditing({ ...row });
                              setBrokenPreviews({});
                              setIsNew(false);
                            }}
                            aria-label="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => remove(row.id)}
                            aria-label="Delete"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isNew ? `Add ${title}` : `Edit ${title}`}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key} className={f.type === 'textarea' || f.type === 'url' ? 'sm:col-span-2' : ''}>
                  {f.type === 'boolean' ? (
                    <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                      <Label htmlFor={`f-${f.key}`} className="font-semibold">{f.label}</Label>
                      <Switch
                        id={`f-${f.key}`}
                        checked={!!editing[f.key]}
                        onCheckedChange={(v) => setEditing({ ...editing, [f.key]: v })}
                      />
                    </div>
                  ) : f.type === 'textarea' ? (
                    <>
                      <Label htmlFor={`f-${f.key}`}>
                        {f.label}
                        {f.required && <span className="text-destructive"> *</span>}
                      </Label>
                      <Textarea
                        id={`f-${f.key}`}
                        rows={3}
                        value={editing[f.key] ?? ''}
                        onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })}
                        className="mt-1.5"
                      />
                    </>
                  ) : f.type === 'select' ? (
                    <>
                      <Label htmlFor={`f-${f.key}`}>{f.label}</Label>
                      <select
                        id={`f-${f.key}`}
                        value={editing[f.key] ?? ''}
                        onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                      >
                        <option value="">Select…</option>
                        {(f.options || []).map((o) => (
                          <option key={o} value={o}>{o}</option>
                        ))}
                      </select>
                    </>
                  ) : f.type === 'list' ? (
                    <>
                      <Label htmlFor={`f-${f.key}`}>
                        {f.label} <span className="font-normal text-muted-foreground">(comma separated)</span>
                      </Label>
                      <Input
                        id={`f-${f.key}`}
                        value={Array.isArray(editing[f.key]) ? editing[f.key].join(', ') : editing[f.key] ?? ''}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            [f.key]: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          })
                        }
                        className="mt-1.5"
                      />
                    </>
                  ) : f.type === 'url' ? (
                    <>
                      <Label htmlFor={`f-${f.key}`}>
                        {f.label}
                        {f.required && <span className="text-destructive"> *</span>}
                      </Label>
                      <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                        <Input
                          id={`f-${f.key}`}
                          type="text"
                          value={editing[f.key] ?? ''}
                          onChange={(e) => {
                            setBrokenPreviews((prev) => ({ ...prev, [f.key]: false }));
                            setEditing({ ...editing, [f.key]: e.target.value });
                          }}
                          placeholder="Paste link or upload file →"
                          className="flex-1"
                        />
                        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-xs font-bold hover:bg-muted">
                          {uploadingKey === f.key ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          Upload
                          <input
                            type="file"
                            className="hidden"
                            accept={
                              f.accept ||
                              (f.key.includes('pdf') ? 'application/pdf,.pdf' : 'image/png,image/jpeg,image/webp')
                            }
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void handleUpload(f.key, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                      {f.helperText && (
                        <p className="mt-1.5 text-xs text-muted-foreground">{f.helperText}</p>
                      )}
                      {f.previewAspect && editing[f.key] && (
                        <div className="mt-3">
                          <div
                            className={`relative w-full overflow-hidden rounded-lg border bg-slate-950 ${
                              f.previewAspect === '7/2' ? 'max-w-full' : 'max-w-md'
                            } ${PREVIEW_ASPECT_CLASS[f.previewAspect]}`}
                          >
                            {brokenPreviews[f.key] ? (
                              <div className="flex h-full items-center justify-center px-4 text-center text-xs text-slate-300">
                                Unable to preview this image URL. Upload a PNG/JPG/WebP or check the link.
                              </div>
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={String(editing[f.key])}
                                alt={String(editing.title || f.label)}
                                className="h-full w-full object-cover object-center"
                                onError={() =>
                                  setBrokenPreviews((prev) => ({ ...prev, [f.key]: true }))
                                }
                              />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                            Live {f.previewAspect} preview — matches how the slider displays on desktop &amp; mobile.
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <Label htmlFor={`f-${f.key}`}>
                        {f.label}
                        {f.required && <span className="text-destructive"> *</span>}
                      </Label>
                      <Input
                        id={`f-${f.key}`}
                        type={f.type === 'number' ? 'number' : 'text'}
                        value={editing[f.key] ?? ''}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            [f.key]:
                              f.type === 'number'
                                ? e.target.value === ''
                                  ? ''
                                  : Number(e.target.value)
                                : e.target.value,
                          })
                        }
                        className="mt-1.5"
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save} disabled={saving || !!uploadingKey}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isNew ? 'Create' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
