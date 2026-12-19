'use client';

import { useEffect, useState } from 'react';
import { MessageSquareMore, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { getAdminToken } from '@/lib/admin-auth';

export default function AcademicsPage() {
  const [data, setData] = useState<{ assignments: any[]; submissions: any[]; doubts: any[]; feedback: any[] }>({
    assignments: [],
    submissions: [],
    doubts: [],
    feedback: [],
  });
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [fbForm, setFbForm] = useState({ student_id: '', category: 'academic', message: '' });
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
      const [aRes, sRes] = await Promise.all([
        fetch('/api/staff?section=academics', { headers: headers(), credentials: 'same-origin' }),
        fetch('/api/admin/students', { headers: headers(), credentials: 'same-origin' }),
      ]);
      const aJ = await aRes.json().catch(() => ({}));
      const sJ = await sRes.json().catch(() => ({}));
      setData({
        assignments: aJ.assignments || [],
        submissions: aJ.submissions || [],
        doubts: aJ.doubts || [],
        feedback: aJ.feedback || [],
      });
      setStudents(sJ.students || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const answerDoubt = async (id: string) => {
    const answer = answers[id] || '';
    if (!answer.trim()) return;
    await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'answer-doubt', id, answer }),
    });
    setMsg('Doubt reply saved.');
    await load();
  };

  const postFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'post-feedback', ...fbForm }),
    });
    if (res.ok) {
      setMsg('Feedback posted for student & parent portals.');
      setFbForm({ ...fbForm, message: '' });
      await load();
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary">
          <MessageSquareMore className="h-6 w-6 text-secondary" /> Assignments, Doubts &amp; Feedback
        </h1>
        <p className="text-sm text-muted-foreground">Respond to student doubts and share academic remarks visible to students and parents.</p>
      </div>

      {msg && <div className="rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-primary">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Post Teacher Feedback</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={postFeedback} className="space-y-3">
              <div>
                <Label>Student</Label>
                <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={fbForm.student_id} onChange={(e) => setFbForm({ ...fbForm, student_id: e.target.value })} required>
                  <option value="">Select student</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.class_label})</option>)}
                </select>
              </div>
              <div>
                <Label>Category</Label>
                <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={fbForm.category} onChange={(e) => setFbForm({ ...fbForm, category: e.target.value })}>
                  <option value="academic">Academic</option>
                  <option value="appreciation">Appreciation</option>
                  <option value="attendance">Attendance</option>
                  <option value="behaviour">Behaviour</option>
                  <option value="reminder">Reminder</option>
                </select>
              </div>
              <div>
                <Label>Message</Label>
                <Textarea value={fbForm.message} onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })} required rows={3} className="mt-1" />
              </div>
              <Button type="submit"><Send className="h-4 w-4" /> Send Feedback</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent Student Submissions ({data.submissions.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3 max-h-[340px] overflow-y-auto">
            {data.submissions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignment submissions yet.</p>
            ) : data.submissions.map((sub) => (
              <div key={sub.id} className="rounded-xl border p-3 text-xs">
                <p className="font-bold">{sub.assignment_title} — {sub.student_name}</p>
                <p className="mt-1 text-muted-foreground">{sub.submission_text || sub.file_url || 'Submitted'}</p>
                <span className="mt-1 inline-block rounded bg-muted px-2 py-0.5 font-semibold capitalize">{sub.status}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Student Doubts ({data.doubts.length})</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {data.doubts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No doubts submitted yet.</p>
          ) : data.doubts.map((d) => (
            <div key={d.id} className="rounded-xl border p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold">{d.title} <span className="font-normal text-muted-foreground">by {d.student_name}</span></p>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold capitalize">{d.status}</span>
              </div>
              <p className="text-sm text-muted-foreground">{d.question}</p>
              {d.answer && (
                <div className="rounded-lg bg-success/10 p-3 text-xs text-success">
                  <strong>Answer:</strong> {d.answer}
                </div>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  placeholder="Write teacher reply..."
                  value={answers[d.id] || ''}
                  onChange={(e) => setAnswers((p) => ({ ...p, [d.id]: e.target.value }))}
                />
                <Button size="sm" onClick={() => answerDoubt(d.id)}>Reply</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
