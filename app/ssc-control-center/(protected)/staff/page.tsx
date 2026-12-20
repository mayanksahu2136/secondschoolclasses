'use client';

import { useCallback, useEffect, useState } from 'react';
import { UserCog, Plus, Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getAdminToken } from '@/lib/admin-auth';
import { STAFF_PERMISSIONS } from '@/lib/rbac';

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    role: 'teacher',
    permissions: ['attendance', 'materials', 'assignments', 'doubts', 'feedback'] as string[],
    batch_ids: [] as string[],
  });

  const headers = useCallback((): Record<string, string> => {
    const t = getAdminToken();
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, bRes] = await Promise.all([
        fetch('/api/staff?section=staff', { headers: headers(), credentials: 'same-origin' }),
        fetch('/api/staff?section=batches', { headers: headers(), credentials: 'same-origin' }),
      ]);
      const sJ = await sRes.json().catch(() => ({}));
      const bJ = await bRes.json().catch(() => ({}));
      setStaff(sJ.staff || []);
      setBatches(bJ.batches || []);
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    load();
  }, [load]);

  const togglePerm = (key: string) => {
    setForm((p) => ({
      ...p,
      permissions: p.permissions.includes(key)
        ? p.permissions.filter((k) => k !== key)
        : [...p.permissions, key],
    }));
  };

  const toggleBatch = (id: string) => {
    setForm((p) => ({
      ...p,
      batch_ids: p.batch_ids.includes(id)
        ? p.batch_ids.filter((k) => k !== id)
        : [...p.batch_ids, id],
    }));
  };

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: headers(),
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'create-staff', ...form }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || 'Could not create staff account');
      setMsg('Staff account created successfully.');
      setForm({ full_name: '', email: '', password: '', phone: '', role: 'teacher', permissions: ['attendance', 'materials'], batch_ids: [] });
      await load();
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/staff', {
        method: 'PATCH',
        headers: headers(),
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'update-staff',
          id: editing.id,
          full_name: editing.full_name,
          role: editing.role,
          permissions: editing.permissions || [],
          batch_ids: editing.batch_ids || [],
          is_active: editing.is_active,
          new_password: editing.new_password || undefined,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || 'Could not update staff account');
      setMsg('Staff permissions and batches updated.');
      setEditing(null);
      await load();
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member: any) => {
    await fetch('/api/staff', {
      method: 'PATCH',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'update-staff', id: member.id, is_active: !member.is_active }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary">
          <UserCog className="h-6 w-6 text-secondary" /> Teachers, Staff &amp; Permissions
        </h1>
        <p className="text-sm text-muted-foreground">Create teacher/staff accounts with strict granular permissions and assigned batches.</p>
      </div>

      {msg && <div className="rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-primary">{msg}</div>}

      <Card>
        <CardHeader><CardTitle className="text-base">Create Staff / Teacher Account</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={createStaff} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div><Label>Full Name</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required className="mt-1" /></div>
              <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className="mt-1" /></div>
              <div><Label>Initial Password (min 8)</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} className="mt-1" /></div>
              <div>
                <Label>Role</Label>
                <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="teacher">Teacher (Limited)</option>
                  <option value="staff">Staff (Limited)</option>
                  <option value="superadmin">Superadmin (Full)</option>
                </select>
              </div>
            </div>

            {form.role !== 'superadmin' && (
              <>
                <div>
                  <Label className="mb-2 block">Allowed Permissions</Label>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {STAFF_PERMISSIONS.map((p) => (
                      <label key={p.key} className="flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-xs font-semibold hover:bg-muted/50">
                        <input type="checkbox" checked={form.permissions.includes(p.key)} onChange={() => togglePerm(p.key)} />
                        {p.label}
                      </label>
                    ))}
                  </div>
                </div>
                {batches.length > 0 && (
                  <div>
                    <Label className="mb-2 block">Assigned Batches</Label>
                    <div className="flex flex-wrap gap-2">
                      {batches.map((b) => (
                        <label key={b.id} className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold">
                          <input type="checkbox" checked={form.batch_ids.includes(b.id)} onChange={() => toggleBatch(b.id)} />
                          {b.name}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Create Account
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Permissions</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {staff.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 font-bold">{m.full_name}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{m.email}</td>
                      <td className="px-4 py-3"><span className="rounded-full bg-secondary/10 px-2.5 py-0.5 text-xs font-bold uppercase text-secondary">{m.role}</span></td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {m.role === 'superadmin' ? 'All modules' : (m.permissions || []).join(', ') || 'None'}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">{m.is_active ? 'Active' : 'Inactive'}</td>
                      <td className="px-4 py-3 text-right space-x-1">
                        {m.role !== 'superadmin' && (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setEditing({ ...m, permissions: [...(m.permissions || [])], batch_ids: [...(m.batch_ids || [])], new_password: '' })}
                              aria-label="Edit staff"
                            >
                              <Pencil className="h-4 w-4 text-primary" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => toggleActive(m)}>
                              {m.is_active ? 'Deactivate' : 'Activate'}
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Staff Access &amp; Batches</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Full Name</Label>
                  <Input value={editing.full_name} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>Role</Label>
                  <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}>
                    <option value="teacher">Teacher (Limited)</option>
                    <option value="staff">Staff (Limited)</option>
                  </select>
                </div>
              </div>
              <div>
                <Label className="mb-2 block">Allowed Permissions</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {STAFF_PERMISSIONS.map((p) => (
                    <label key={p.key} className="flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={(editing.permissions || []).includes(p.key)}
                        onChange={() =>
                          setEditing((prev: any) => ({
                            ...prev,
                            permissions: prev.permissions.includes(p.key)
                              ? prev.permissions.filter((k: string) => k !== p.key)
                              : [...prev.permissions, p.key],
                          }))
                        }
                      />
                      {p.label}
                    </label>
                  ))}
                </div>
              </div>
              {batches.length > 0 && (
                <div>
                  <Label className="mb-2 block">Assigned Batches</Label>
                  <div className="flex flex-wrap gap-2">
                    {batches.map((b) => (
                      <label key={b.id} className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={(editing.batch_ids || []).includes(b.id)}
                          onChange={() =>
                            setEditing((prev: any) => ({
                              ...prev,
                              batch_ids: prev.batch_ids.includes(b.id)
                                ? prev.batch_ids.filter((k: string) => k !== b.id)
                                : [...prev.batch_ids, b.id],
                            }))
                          }
                        />
                        {b.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <Label>Reset Password (optional, min 8 chars)</Label>
                <Input type="password" value={editing.new_password || ''} onChange={(e) => setEditing({ ...editing, new_password: e.target.value })} placeholder="Leave blank to keep current password" className="mt-1" />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
