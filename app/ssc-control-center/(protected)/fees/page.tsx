'use client';

import { useEffect, useState } from 'react';
import { IndianRupee, Plus, Trash2, Loader2, Pencil } from 'lucide-react';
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

export default function FeesPage() {
  const [fees, setFees] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({
    student_id: '',
    title: 'Tuition Fee',
    amount_due: '',
    amount_paid: '0',
    due_date: '',
    receipt_no: '',
    payment_method: 'UPI',
    notes: '',
  });
  const [msg, setMsg] = useState('');

  const headers = (): Record<string, string> => {
    const t = getAdminToken();
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  };

  const load = async () => {
    setLoading(true);
    try {
      const [fRes, sRes] = await Promise.all([
        fetch('/api/staff?section=fees', { headers: headers(), credentials: 'same-origin' }),
        fetch('/api/admin/students', { headers: headers(), credentials: 'same-origin' }),
      ]);
      const fJson = await fRes.json().catch(() => ({}));
      const sJson = await sRes.json().catch(() => ({}));
      setFees(fJson.fees || []);
      const stu = sJson.students || [];
      setStudents(stu);
      if (stu[0]?.id && !form.student_id) setForm((p) => ({ ...p, student_id: stu[0].id }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: headers(),
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'create-fee', ...form }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || 'Failed to add fee record');
      setMsg('Fee record created.');
      setForm((p) => ({ ...p, amount_due: '', amount_paid: '0', receipt_no: '', notes: '' }));
      await load();
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const markPaid = async (f: any) => {
    await fetch('/api/staff', {
      method: 'PATCH',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({
        action: 'update-fee',
        id: f.id,
        amount_due: f.amount_due,
        amount_paid: f.amount_due,
        status: 'paid',
        receipt_no: f.receipt_no || `SSC-${Date.now().toString().slice(-6)}`,
        payment_method: f.payment_method || 'UPI',
        notes: f.notes || '',
      }),
    });
    await load();
  };

  const saveEditFee = async () => {
    if (!editing) return;
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/staff', {
        method: 'PATCH',
        headers: headers(),
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'update-fee',
          id: editing.id,
          amount_due: editing.amount_due,
          amount_paid: editing.amount_paid,
          status: editing.status,
          receipt_no: editing.receipt_no || '',
          payment_method: editing.payment_method || '',
          notes: editing.notes || '',
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || 'Could not update fee record');
      setMsg('Fee record updated.');
      setEditing(null);
      await load();
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteFee = async (id: string) => {
    if (!confirm('Delete this fee record?')) return;
    await fetch(`/api/staff?type=fee&id=${encodeURIComponent(id)}`, { method: 'DELETE', headers: headers(), credentials: 'same-origin' });
    await load();
  };

  const totalDue = fees.reduce((s, f) => s + Number(f.amount_due || 0), 0);
  const totalPaid = fees.reduce((s, f) => s + Number(f.amount_paid || 0), 0);
  const totalPending = Math.max(0, totalDue - totalPaid);
  const overdueCount = fees.filter((f) => f.status === 'overdue').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary">
          <IndianRupee className="h-6 w-6 text-secondary" /> Fees &amp; Payments
        </h1>
        <p className="text-sm text-muted-foreground">Track fee dues, partial instalments, receipts, and parent payment history.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Billed</p><p className="mt-1 text-xl font-extrabold text-primary">₹{totalDue.toLocaleString('en-IN')}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Collected</p><p className="mt-1 text-xl font-extrabold text-success">₹{totalPaid.toLocaleString('en-IN')}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Pending Dues</p><p className="mt-1 text-xl font-extrabold text-amber-600">₹{totalPending.toLocaleString('en-IN')}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Overdue Invoices</p><p className="mt-1 text-xl font-extrabold text-destructive">{overdueCount}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Add Fee / Payment Record</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={createFee} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label>Student</Label>
              <select className="mt-1.5 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} required>
                {students.length === 0 && <option value="">No students yet</option>}
                {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.class_label || s.phone})</option>)}
              </select>
            </div>
            <div>
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1.5" required />
            </div>
            <div>
              <Label>Amount Due (₹)</Label>
              <Input type="number" min="0" value={form.amount_due} onChange={(e) => setForm({ ...form, amount_due: e.target.value })} className="mt-1.5" required />
            </div>
            <div>
              <Label>Amount Paid (₹)</Label>
              <Input type="number" min="0" value={form.amount_paid} onChange={(e) => setForm({ ...form, amount_paid: e.target.value })} className="mt-1.5" />
            </div>
            <div>
              <Label>Due Date</Label>
              <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="mt-1.5" />
            </div>
            <div>
              <Label>Method</Label>
              <Input value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} placeholder="UPI / Cash / Bank" className="mt-1.5" />
            </div>
            <div>
              <Label>Receipt No.</Label>
              <Input value={form.receipt_no} onChange={(e) => setForm({ ...form, receipt_no: e.target.value })} className="mt-1.5" />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={saving || !form.student_id} className="w-full">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add Record
              </Button>
            </div>
          </form>
          {msg && <p className="mt-3 text-xs font-semibold text-primary">{msg}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Due / Paid</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Receipt</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {fees.map((f) => (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-bold">{f.student_name}</td>
                      <td className="px-4 py-3">{f.title}</td>
                      <td className="px-4 py-3">₹{Number(f.amount_due).toLocaleString('en-IN')} / <span className="font-bold text-success">₹{Number(f.amount_paid).toLocaleString('en-IN')}</span></td>
                      <td className="px-4 py-3"><span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold capitalize">{f.status}</span></td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{f.receipt_no || '—'}</td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <Button size="icon" variant="ghost" onClick={() => setEditing({ ...f })} aria-label="Edit fee">
                          <Pencil className="h-4 w-4 text-primary" />
                        </Button>
                        {f.status !== 'paid' && (
                          <Button size="sm" variant="outline" onClick={() => markPaid(f)}>Mark Paid</Button>
                        )}
                        <Button size="icon" variant="ghost" onClick={() => deleteFee(f.id)} aria-label="Delete fee">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {fees.length === 0 && (
                    <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No fee records yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Update Fee / Partial Payment</DialogTitle></DialogHeader>
          {editing && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2 text-xs text-muted-foreground">
                <strong className="text-foreground">{editing.student_name}</strong> — {editing.title}
              </div>
              <div>
                <Label>Amount Due (₹)</Label>
                <Input type="number" min="0" value={editing.amount_due} onChange={(e) => setEditing({ ...editing, amount_due: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label>Amount Paid (₹)</Label>
                <Input type="number" min="0" value={editing.amount_paid} onChange={(e) => setEditing({ ...editing, amount_paid: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label>Status</Label>
                <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm">
                  <option value="pending">Pending</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>
              <div>
                <Label>Method</Label>
                <Input value={editing.payment_method || ''} onChange={(e) => setEditing({ ...editing, payment_method: e.target.value })} className="mt-1" />
              </div>
              <div className="sm:col-span-2">
                <Label>Receipt No.</Label>
                <Input value={editing.receipt_no || ''} onChange={(e) => setEditing({ ...editing, receipt_no: e.target.value })} className="mt-1" />
              </div>
              <div className="sm:col-span-2">
                <Label>Notes</Label>
                <Input value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} className="mt-1" />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={saveEditFee} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
