'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Download, StickyNote, Trash2, UserCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { adminCrud } from '@/lib/admin-crud';
import { getAdminToken } from '@/lib/admin-auth';
import { toast } from 'sonner';

const STATUSES = ['New', 'Contacted', 'Follow-up', 'Converted', 'Closed'] as const;

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const rows = await adminCrud<any>({
        operation: 'select', table: 'enquiries', data: { orderBy: 'created_at', ascending: false },
      });
      setEnquiries(rows);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => enquiries.filter((e) => {
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      e.student_name?.toLowerCase().includes(q) ||
      e.mobile?.includes(q) ||
      e.class_interested?.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    const matchesDate = !dateFilter || e.created_at?.startsWith(dateFilter);
    return matchesQuery && matchesStatus && matchesDate;
  }), [enquiries, query, statusFilter, dateFilter]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await adminCrud({ operation: 'update', table: 'enquiries', id, data: { status } });
      toast.success(`Marked as ${status}`);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await adminCrud({
        operation: 'update', table: 'enquiries', id: selected.id, data: { internal_notes: notes },
      });
      toast.success('Notes saved');
      setEnquiries((prev) => prev.map((e) => (e.id === selected.id ? { ...e, internal_notes: notes } : e)));
      setSelected(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const approveAsStudent = async (e: any) => {
    if (!window.confirm(`Approve "${e.student_name}" as an active OTP student? Their mobile and guardian number will be linked.`)) return;
    try {
      const token = getAdminToken();
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({ enquiry_id: e.id, action: 'approve-enquiry' }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || 'Approval failed');
      toast.success(`Student account activated for ${e.student_name}`);
      setEnquiries((prev) => prev.map((row) => (row.id === e.id ? { ...row, status: 'Converted' } : row)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed');
    }
  };

  const deleteEnquiry = async (id: string) => {
    if (!window.confirm('Delete this enquiry? This cannot be undone.')) return;
    try {
      await adminCrud({ operation: 'delete', table: 'enquiries', id });
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      toast.success('Enquiry deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const exportCsv = () => {
    const header = ['Date', 'Student', 'Parent', 'Mobile', 'Email', 'Class', 'Subject', 'Mode', 'Status', 'Message'];
    const rows = filtered.map((e) => [
      new Date(e.created_at).toLocaleString('en-IN'),
      e.student_name, e.parent_name || '', e.mobile, e.email || '',
      e.class_interested, e.subject || '', e.preferred_mode, e.status, e.message || '',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold">Enquiry Management</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} enquiry(ies)</p>
        </div>
        <Button variant="outline" className="font-bold" onClick={exportCsv}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, mobile, class…" className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:w-[160px]" aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="sm:w-[160px]" aria-label="Filter by date" />
      </div>

      <Card className="mt-5">
        <CardContent className="pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">No enquiries match your filters.</p>
          ) : (
            <div className="divide-y">
              {filtered.map((e) => (
                <div key={e.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-extrabold">{e.student_name}</p>
                      <Badge
                        variant={e.status === 'New' ? 'default' : e.status === 'Converted' ? 'default' : 'secondary'}
                        className={e.status === 'Converted' ? 'bg-success text-[11px] font-semibold' : 'text-[11px] font-semibold'}
                      >
                        {e.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {e.class_interested} - {e.preferred_mode} - {e.mobile}
                      {e.parent_name ? ` - Parent: ${e.parent_name}` : ''}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(e.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Select value={e.status} onValueChange={(v) => updateStatus(e.id, v)}>
                      <SelectTrigger className="h-9 w-[130px] text-xs" aria-label="Update status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {e.status !== 'Converted' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="font-bold text-success border-success/40"
                        onClick={() => approveAsStudent(e)}
                      >
                        <UserCheck className="h-4 w-4" /> Approve
                      </Button>
                    )}
                    <Button
                      variant="outline" size="sm" className="font-bold"
                      onClick={() => { setSelected(e); setNotes(e.internal_notes || ''); }}
                    >
                      <StickyNote className="h-4 w-4" /> Notes
                    </Button>
                    <Button
                      variant="ghost" size="sm" className="text-destructive"
                      aria-label="Delete enquiry"
                      onClick={() => deleteEnquiry(e.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Enquiry Details & Notes</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-3">
                <p><span className="font-bold">Student:</span> {selected.student_name}</p>
                <p><span className="font-bold">Mobile:</span> {selected.mobile}</p>
                <p><span className="font-bold">Email:</span> {selected.email || '—'}</p>
                <p><span className="font-bold">Class:</span> {selected.class_interested}</p>
                <p><span className="font-bold">Mode:</span> {selected.preferred_mode}</p>
                <p><span className="font-bold">Source:</span> {selected.source_page || '—'}</p>
              </div>
              {selected.message && (
                <p className="rounded-xl border p-3"><span className="font-bold">Message:</span> {selected.message}</p>
              )}
              <div>
                <Label htmlFor="internal-notes">Internal Notes</Label>
                <Textarea id="internal-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1.5" placeholder="Called on…, follow up next week…" />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button onClick={saveNotes} disabled={saving} className="font-bold">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Notes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
