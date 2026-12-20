'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckSquare,
  HelpCircle,
  MessageSquareMore,
  Trophy,
  Bell,
  FileText,
  IndianRupee,
  Megaphone,
  Send,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { getStudentToken } from '@/components/student/auth-forms';

export default function StudentAcademicsPage() {
  const [data, setData] = useState<any | null>(null);
  const [doubt, setDoubt] = useState({ subject: '', title: '', question: '' });
  const [subTexts, setSubTexts] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  const headers = useCallback((): Record<string, string> => {
    const t = getStudentToken();
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  }, []);

  const load = useCallback(async () => {
    const res = await fetch('/api/student/portal', { headers: headers(), credentials: 'same-origin' });
    const j = await res.json().catch(() => ({}));
    if (res.ok) setData(j);
  }, [headers]);

  useEffect(() => {
    load();
  }, [load]);

  const askDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/student/portal', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'ask-doubt', ...doubt }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      setDoubt({ subject: '', title: '', question: '' });
      setMsg('Your doubt has been submitted to faculty.');
      await load();
    } else {
      setMsg(j?.error || 'Could not submit doubt.');
    }
  };

  const submitAssignment = async (assignmentId: string) => {
    const text = subTexts[assignmentId] || '';
    if (!text.trim()) return;
    setMsg('');
    const res = await fetch('/api/student/portal', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'submit-assignment', assignment_id: assignmentId, submission_text: text }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      setMsg('Assignment submitted!');
      await load();
    } else {
      setMsg(j?.error || 'Could not submit assignment.');
    }
  };

  const markNotifRead = async (id: string) => {
    await fetch('/api/student/portal', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'mark-notification-read', id }),
    }).catch(() => {});
    await load();
  };

  if (!data) {
    return <div className="flex justify-center py-16"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }

  const present = (data.attendance || []).filter((r: any) => r.status === 'present' || r.status === 'late').length;
  const total = (data.attendance || []).length;
  const pct = total > 0 ? Math.round((present / total) * 100) : 0;

  const totalDue = (data.fees || []).reduce((s: number, f: any) => s + Number(f.amount_due || 0), 0);
  const totalPaid = (data.fees || []).reduce((s: number, f: any) => s + Number(f.amount_paid || 0), 0);
  const pendingFees = Math.max(0, totalDue - totalPaid);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-primary">My Academics &amp; Progress</h1>
        <p className="text-sm text-muted-foreground">Timetable, attendance, assignments, fees, doubt desk, leaderboard, and teacher feedback.</p>
      </div>
      {msg && <div className="rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-primary">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-4 w-4 text-secondary" /> Weekly Timetable</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {(data.timetable || []).length === 0 ? (
              <p className="text-muted-foreground">No batch timetable assigned yet.</p>
            ) : data.timetable.map((slot: any) => (
              <div key={slot.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
                <div><p className="font-bold">{slot.day_of_week} · {slot.subject}</p><p className="text-muted-foreground">{slot.room_or_link || slot.mode}{slot.teacher_name ? ` · ${slot.teacher_name}` : ''}</p></div>
                <span className="font-semibold text-primary">{slot.start_time}–{slot.end_time}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><CheckSquare className="h-4 w-4 text-success" /> Attendance ({pct}%)</CardTitle></CardHeader>
          <CardContent className="max-h-60 space-y-2 overflow-y-auto text-xs">
            {total === 0 ? (
              <p className="text-muted-foreground">No attendance marked yet.</p>
            ) : data.attendance.slice(0, 20).map((a: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-lg border px-3 py-1.5">
                <span>{new Date(a.attendance_date).toLocaleDateString('en-IN')}{a.remarks ? ` · ${a.remarks}` : ''}</span>
                <span className={`font-bold capitalize ${a.status === 'present' ? 'text-success' : a.status === 'absent' ? 'text-destructive' : 'text-amber-600'}`}>{a.status}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
            <span className="flex items-center gap-2"><IndianRupee className="h-4 w-4 text-secondary" /> Fee Status &amp; Payment History</span>
            {(data.fees || []).length > 0 && (
              <span className="text-xs font-semibold text-muted-foreground">
                Paid: <strong className="text-success">₹{totalPaid.toLocaleString('en-IN')}</strong> · Pending: <strong className="text-amber-600">₹{pendingFees.toLocaleString('en-IN')}</strong>
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {(data.fees || []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No fee invoices posted yet.</p>
          ) : (
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="border-b uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Due</th>
                  <th className="py-2 pr-3">Paid</th>
                  <th className="py-2 pr-3">Receipt</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.fees.map((f: any) => (
                  <tr key={f.id}>
                    <td className="py-2 pr-3 font-bold">{f.title}</td>
                    <td className="py-2 pr-3">₹{Number(f.amount_due).toLocaleString('en-IN')}</td>
                    <td className="py-2 pr-3 font-semibold text-success">₹{Number(f.amount_paid).toLocaleString('en-IN')}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{f.receipt_no || '—'}</td>
                    <td className="py-2 capitalize">{f.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileText className="h-4 w-4 text-secondary" /> Assignments</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {(data.assignments || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No assignments published yet.</p>
          ) : data.assignments.map((a: any) => (
            <div key={a.id} className="space-y-2 rounded-xl border p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold">{a.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {[a.subject, a.due_date ? `Due ${String(a.due_date).slice(0, 10)}` : '', `${a.max_marks || 10} marks`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="text-xs font-semibold text-secondary capitalize">
                  {a.submission_status ? `${a.submission_status}${a.submission_score !== null && a.submission_score !== undefined ? ` (${a.submission_score}/${a.max_marks || 10})` : ''}` : 'Pending'}
                </span>
              </div>
              {a.description && <p className="text-xs text-muted-foreground">{a.description}</p>}
              {a.attachment_url && (
                <a href={a.attachment_url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-semibold text-secondary hover:underline">
                  View Attachment
                </a>
              )}
              {a.submission_feedback && (
                <p className="rounded-lg bg-success/10 px-3 py-2 text-xs text-success">
                  <strong>Teacher Remarks:</strong> {a.submission_feedback}
                </p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  placeholder="Write answer summary or paste link..."
                  value={subTexts[a.id] ?? a.submission_text ?? ''}
                  onChange={(e) => setSubTexts((p) => ({ ...p, [a.id]: e.target.value }))}
                />
                <Button size="sm" onClick={() => submitAssignment(a.id)}>Submit</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><HelpCircle className="h-4 w-4 text-secondary" /> Ask a Doubt</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={askDoubt} className="space-y-3">
              <div><Label>Subject</Label><Input value={doubt.subject} onChange={(e) => setDoubt({ ...doubt, subject: e.target.value })} placeholder="Mathematics / Physics" className="mt-1" /></div>
              <div><Label>Topic / Title</Label><Input value={doubt.title} onChange={(e) => setDoubt({ ...doubt, title: e.target.value })} required className="mt-1" /></div>
              <div><Label>Question</Label><Textarea value={doubt.question} onChange={(e) => setDoubt({ ...doubt, question: e.target.value })} required rows={3} className="mt-1" /></div>
              <Button type="submit" size="sm"><Send className="h-4 w-4" /> Submit Doubt</Button>
            </form>
            <div className="space-y-2 border-t pt-3">
              {(data.doubts || []).map((d: any) => (
                <div key={d.id} className="rounded-lg border p-3 text-xs">
                  <p className="font-bold">{d.title} <span className="capitalize text-secondary">({d.status})</span></p>
                  <p className="text-muted-foreground">{d.question}</p>
                  {d.answer && <p className="mt-1 rounded bg-success/10 p-2 text-success"><strong>Reply:</strong> {d.answer}</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-amber-500" /> Test Leaderboard</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(data.leaderboard || []).length === 0 ? (
                <p className="text-muted-foreground">Leaderboard updates after mock test submissions.</p>
              ) : data.leaderboard.map((l: any, idx: number) => (
                <div key={`${l.student_name}-${idx}`} className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <span className="font-bold">#{idx + 1} {l.student_name}</span>
                  <span className="font-extrabold text-primary">{l.avg_percentage}% ({l.tests_count} tests)</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Megaphone className="h-4 w-4 text-secondary" /> Announcements</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(data.announcements || []).length === 0 ? (
                <p className="text-muted-foreground">No announcements yet.</p>
              ) : data.announcements.map((a: any) => (
                <div key={a.id} className="rounded-lg border-l-2 border-secondary bg-muted/40 p-2.5">
                  <p className="font-bold">{a.title}</p>
                  <p className="text-muted-foreground">{a.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><MessageSquareMore className="h-4 w-4 text-secondary" /> Teacher Feedback &amp; Notifications</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(data.feedback || []).map((f: any) => (
                <div key={f.id} className="rounded-lg border p-2.5">
                  <p className="font-bold capitalize text-secondary">{f.category} · {f.teacher_name}</p>
                  <p>{f.message}</p>
                </div>
              ))}
              {(data.notifications || []).map((n: any) => (
                <div key={n.id} className="flex items-start justify-between gap-2 rounded-lg bg-muted/50 p-2.5">
                  <div className="flex items-start gap-2">
                    <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                    <div><p className="font-bold">{n.title}</p><p className="text-muted-foreground">{n.body}</p></div>
                  </div>
                  {!n.is_read && n.recipient_type === 'student' && (
                    <button
                      type="button"
                      onClick={() => markNotifRead(n.id)}
                      className="shrink-0 text-[11px] font-semibold text-secondary hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))}
              {(data.feedback || []).length === 0 && (data.notifications || []).length === 0 && (
                <p className="text-muted-foreground">No feedback or notifications yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
