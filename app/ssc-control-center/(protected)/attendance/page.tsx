'use client';

import { useEffect, useState } from 'react';
import { CheckSquare, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getAdminToken } from '@/lib/admin-auth';

export default function AttendancePage() {
  const [batches, setBatches] = useState<any[]>([]);
  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<any[]>([]);
  const [marks, setMarks] = useState<Record<string, { status: string; remarks: string }>>({});
  const [report, setReport] = useState<{ summary: any[]; recent: any[] }>({ summary: [], recent: [] });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const authHeaders = (): Record<string, string> => {
    const t = getAdminToken();
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  };

  useEffect(() => {
    fetch('/api/staff?section=batches', { headers: authHeaders(), credentials: 'same-origin' })
      .then((r) => r.json())
      .then((j) => {
        const list = j.batches || [];
        setBatches(list);
        if (list[0]?.id) setBatchId(list[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!batchId || !date) return;
    setLoading(true);
    setMessage('');
    Promise.all([
      fetch(`/api/staff?section=attendance&batchId=${encodeURIComponent(batchId)}&date=${encodeURIComponent(date)}`, {
        headers: authHeaders(),
        credentials: 'same-origin',
      }).then((r) => r.json()),
      fetch(`/api/staff?section=attendance-report&batchId=${encodeURIComponent(batchId)}`, {
        headers: authHeaders(),
        credentials: 'same-origin',
      }).then((r) => r.json()),
    ])
      .then(([j, rj]) => {
        const stu = j.students || [];
        setStudents(stu);
        const map: Record<string, { status: string; remarks: string }> = {};
        stu.forEach((s: any) => {
          map[s.id] = { status: 'present', remarks: '' };
        });
        (j.records || []).forEach((rec: any) => {
          map[rec.student_id] = { status: rec.status, remarks: rec.remarks || '' };
        });
        setMarks(map);
        setReport({ summary: rj.summary || [], recent: rj.recent || [] });
      })
      .finally(() => setLoading(false));
  }, [batchId, date]);

  const saveAttendance = async () => {
    setSaving(true);
    setMessage('');
    try {
      const entries = students.map((s) => ({
        student_id: s.id,
        status: marks[s.id]?.status || 'present',
        remarks: marks[s.id]?.remarks || '',
      }));
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'mark-attendance', batch_id: batchId, attendance_date: date, entries }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || 'Could not save attendance');
      setMessage('Attendance saved to database.');
      const rj = await fetch(`/api/staff?section=attendance-report&batchId=${encodeURIComponent(batchId)}`, {
        headers: authHeaders(),
        credentials: 'same-origin',
      }).then((r) => r.json()).catch(() => ({}));
      setReport({ summary: rj.summary || [], recent: rj.recent || [] });
    } catch (e: any) {
      setMessage(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary">
          <CheckSquare className="h-6 w-6 text-secondary" /> Attendance Management
        </h1>
        <p className="text-sm text-muted-foreground">Select a batch and date to mark or update attendance.</p>
      </div>

      <Card>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
          <div>
            <Label>Batch</Label>
            <select
              className="mt-1.5 h-10 w-full rounded-lg border bg-background px-3 text-sm"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
            >
              {batches.length === 0 && <option value="">No batches available</option>}
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.class_label ? `(${b.class_label})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5" />
          </div>
          <div className="flex items-end">
            <Button onClick={saveAttendance} disabled={saving || students.length === 0} className="w-full sm:w-auto">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Attendance
            </Button>
          </div>
        </CardContent>
      </Card>

      {message && (
        <div className="rounded-xl border bg-card px-4 py-3 text-sm font-semibold text-primary">{message}</div>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading students…
            </div>
          ) : students.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No active students assigned to this batch yet. Assign students to a batch from Student Management.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Roll</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{s.roll_number || '—'}</td>
                      <td className="px-4 py-3 font-bold">{s.full_name}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {['present', 'absent', 'late', 'excused'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setMarks((prev) => ({ ...prev, [s.id]: { ...prev[s.id], status: st } }))}
                              className={`rounded-md border px-2.5 py-1 text-xs font-bold capitalize ${
                                marks[s.id]?.status === st
                                  ? st === 'present'
                                    ? 'border-success bg-success text-white'
                                    : st === 'absent'
                                      ? 'border-destructive bg-destructive text-white'
                                      : 'border-amber-500 bg-amber-500 text-white'
                                  : 'bg-background text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Input
                          value={marks[s.id]?.remarks || ''}
                          onChange={(e) => setMarks((prev) => ({ ...prev, [s.id]: { ...prev[s.id], remarks: e.target.value } }))}
                          placeholder="Optional note"
                          className="h-8 text-xs"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {batchId && report.summary.length > 0 && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="text-base font-extrabold text-primary">Batch Attendance Summary</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Days</th>
                    <th className="py-2 pr-3">Present</th>
                    <th className="py-2 pr-3">Absent</th>
                    <th className="py-2 pr-3">Late</th>
                    <th className="py-2">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {report.summary.map((r) => (
                    <tr key={r.student_id}>
                      <td className="py-2 pr-3 font-bold">{r.full_name}</td>
                      <td className="py-2 pr-3">{r.total_days}</td>
                      <td className="py-2 pr-3 text-success font-semibold">{r.present_days}</td>
                      <td className="py-2 pr-3 text-destructive font-semibold">{r.absent_days}</td>
                      <td className="py-2 pr-3 text-amber-600 font-semibold">{r.late_days}</td>
                      <td className="py-2 font-extrabold text-primary">{r.pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
