'use client';

import { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckSquare,
  HelpCircle,
  MessageSquareMore,
  Trophy,
  Bell,
  FileText,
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

  const headers = () => {
    const t = getStudentToken();
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  };

  const load = async () => {
    const res = await fetch('/api/student/portal', { headers: headers(), credentials: 'same-origin' });
    const j = await res.json().catch(() => ({}));
    if (res.ok) setData(j);
  };

  useEffect(() => { load(); }, []);

  const askDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/student/portal', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'ask-doubt', ...doubt }),
    });
    if (res.ok) {
      setDoubt({ subject: '', title: '', question: '' });
      setMsg('Your doubt has been submitted to faculty.');
      await load();
    }
  };

  const submitAssignment = async (assignmentId: string) => {
    const text = subTexts[assignmentId] || '';
    if (!text.trim()) return;
    const res = await fetch('/api/student/portal', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'submit-assignment', assignment_id: assignmentId, submission_text: text }),
    });
    if (res.ok) {
      setMsg('Assignment submitted!');
      await load();
    }
  };

  if (!data) {
    return <div className="flex justify-center py-16"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }

  const present = (data.attendance || []).filter((r: any) => r.status === 'present' || r.status === 'late').length;
  const total = (data.attendance || []).length;
  const pct = total > 0 ? Math.round((present / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-primary">My Academics &amp; Progress</h1>
        <p className="text-sm text-muted-foreground">Timetable, attendance, assignments, doubt desk, leaderboard, and teacher feedback.</p>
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
                <div><p className="font-bold">{slot.day_of_week} · {slot.subject}</p><p className="text-muted-foreground">{slot.room_or_link || slot.mode}</p></div>
                <span className="font-semibold text-primary">{slot.start_time}–{slot.end_time}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><CheckSquare className="h-4 w-4 text-success" /> Attendance ({pct}%)</CardTitle></CardHeader>
          <CardContent className="space-y-2 max-h-60 overflow-y-auto text-xs">
            {total === 0 ? (
              <p className="text-muted-foreground">No attendance marked yet.</p>
            ) : data.attendance.slice(0, 20).map((a: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-lg border px-3 py-1.5">
                <span>{new Date(a.attendance_date).toLocaleDateString('en-IN')}</span>
                <span className={`font-bold capitalize ${a.status === 'present' ? 'text-success' : a.status === 'absent' ? 'text-destructive' : 'text-amber-600'}`}>{a.status}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileText className="h-4 w-4 text-secondary" /> Assignments</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {(data.assignments || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No assignments published yet.</p>
          ) : data.assignments.map((a: any) => (
            <div key={a.id} className="rounded-xl border p-4 space-y-2">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="text-sm font-extrabold">{a.title}</p>
                <span className="text-xs font-semibold text-secondary">{a.submission_status ? `Submitted (${a.submission_status})` : 'Pending'}</span>
              </div>
              <p className="text-xs text-muted-foreground">{a.description}</p>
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
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><MessageSquareMore className="h-4 w-4 text-secondary" /> Teacher Feedback &amp; Notifications</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(data.feedback || []).map((f: any) => (
                <div key={f.id} className="rounded-lg border p-2.5">
                  <p className="font-bold capitalize text-secondary">{f.category} · {f.teacher_name}</p>
                  <p>{f.message}</p>
                </div>
              ))}
              {(data.notifications || []).map((n: any) => (
                <div key={n.id} className="flex items-start gap-2 rounded-lg bg-muted/50 p-2.5">
                  <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                  <div><p className="font-bold">{n.title}</p><p className="text-muted-foreground">{n.body}</p></div>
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
