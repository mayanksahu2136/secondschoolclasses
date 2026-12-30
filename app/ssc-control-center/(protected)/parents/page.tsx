'use client';

import { useCallback, useEffect, useState } from 'react';
import { HeartHandshake, Plus, Link2, Loader2, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { getAdminToken } from '@/lib/admin-auth';

export default function ParentsPage() {
  const [parents, setParents] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pForm, setPForm] = useState({ full_name: '', phone: '', email: '', password: '' });
  const [linkForm, setLinkForm] = useState({ parent_id: '', student_id: '', relationship: 'Parent' });
  const [pwDrafts, setPwDrafts] = useState<Record<string, string>>({});
  const [savingPwId, setSavingPwId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const headers = useCallback((): Record<string, string> => {
    const t = getAdminToken();
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([
        fetch('/api/staff?section=parents', { headers: headers(), credentials: 'same-origin' }),
        fetch('/api/admin/students', { headers: headers(), credentials: 'same-origin' }),
      ]);
      const pJ = await pRes.json().catch(() => ({}));
      const sJ = await sRes.json().catch(() => ({}));
      setParents(pJ.parents || []);
      setStudents(sJ.students || []);
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    load();
  }, [load]);

  const createParent = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    if (pForm.password && pForm.password.length < 6) {
      setMsg('Password must be at least 6 characters.');
      return;
    }
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'create-parent', ...pForm }),
    });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? 'Parent record saved.' : j?.error || 'Error');
    if (res.ok) {
      setPForm({ full_name: '', phone: '', email: '', password: '' });
      await load();
    }
  };

  const resetParentPassword = async (parentId: string) => {
    const newPassword = (pwDrafts[parentId] || '').trim();
    if (newPassword.length < 6) {
      setMsg('Password must be at least 6 characters.');
      return;
    }
    setSavingPwId(parentId);
    setMsg('');
    try {
      const res = await fetch('/api/staff', {
        method: 'PATCH',
        headers: headers(),
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'reset-parent-password', id: parentId, newPassword }),
      });
      const j = await res.json().catch(() => ({}));
      setMsg(res.ok ? 'Parent password updated.' : j?.error || 'Error');
      if (res.ok) {
        setPwDrafts((prev) => ({ ...prev, [parentId]: '' }));
        await load();
      }
    } finally {
      setSavingPwId(null);
    }
  };

  const linkChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'link-parent-student', ...linkForm }),
    });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? 'Child linked to parent.' : j?.error || 'Error');
    if (res.ok) await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary">
          <HeartHandshake className="h-6 w-6 text-secondary" /> Parent &amp; Guardian Accounts
        </h1>
        <p className="text-sm text-muted-foreground">Manage guardian accounts, optional passwords, and linked children.</p>
      </div>

      {msg && <div className="rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-primary">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Add / Update Parent</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createParent} className="space-y-3">
              <div><Label>Full Name</Label><Input value={pForm.full_name} onChange={(e) => setPForm({ ...pForm, full_name: e.target.value })} required className="mt-1" /></div>
              <div><Label>Mobile (10-digit Indian)</Label><Input value={pForm.phone} onChange={(e) => setPForm({ ...pForm, phone: e.target.value })} required className="mt-1" /></div>
              <div><Label>Email (optional)</Label><Input type="email" value={pForm.email} onChange={(e) => setPForm({ ...pForm, email: e.target.value })} className="mt-1" /></div>
              <div><Label>Password (optional, min 6 chars)</Label><Input type="password" value={pForm.password} onChange={(e) => setPForm({ ...pForm, password: e.target.value })} placeholder="Leave blank for OTP only" className="mt-1" /></div>
              <Button type="submit"><Plus className="h-4 w-4" /> Save Parent</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Link Child to Parent</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={linkChild} className="space-y-3">
              <div>
                <Label>Parent</Label>
                <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={linkForm.parent_id} onChange={(e) => setLinkForm({ ...linkForm, parent_id: e.target.value })} required>
                  <option value="">Select parent</option>
                  {parents.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.phone})</option>)}
                </select>
              </div>
              <div>
                <Label>Student</Label>
                <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={linkForm.student_id} onChange={(e) => setLinkForm({ ...linkForm, student_id: e.target.value })} required>
                  <option value="">Select student</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.class_label || s.phone})</option>)}
                </select>
              </div>
              <div><Label>Relationship</Label><Input value={linkForm.relationship} onChange={(e) => setLinkForm({ ...linkForm, relationship: e.target.value })} className="mt-1" /></div>
              <Button type="submit" variant="outline"><Link2 className="h-4 w-4" /> Link Student</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Parent</th>
                    <th className="px-4 py-3">Mobile</th>
                    <th className="px-4 py-3">Linked Children</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Login Password</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {parents.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-bold">{p.full_name}</td>
                      <td className="px-4 py-3">{p.phone}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {(p.children || []).length > 0
                          ? p.children.map((c: any) => `${c.full_name} (${c.class_label || 'SSC'})`).join(', ')
                          : 'No linked children'}
                      </td>
                      <td className="px-4 py-3 capitalize">
                        <Badge variant={p.status === 'active' ? 'default' : 'secondary'}>{p.status}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Badge variant={p.has_password ? 'default' : 'secondary'} className="whitespace-nowrap text-[10px]">
                            {p.has_password ? 'Set' : 'OTP Only'}
                          </Badge>
                          <Input
                            type="password"
                            placeholder="New pw"
                            value={pwDrafts[p.id] || ''}
                            onChange={(e) => setPwDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className="h-8 w-28 text-xs"
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={savingPwId === p.id}
                            onClick={() => resetParentPassword(p.id)}
                            className="h-8 px-2.5 text-xs"
                          >
                            {savingPwId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
                            Save
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {parents.length === 0 && (
                    <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No parents registered yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
