'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquareMore, Send, Loader2, Plus, Trash2, CheckCircle2 } from 'lucide-react';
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
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<Record<string, { score: string; feedback: string; status: string }>>({});
  const [fbForm, setFbForm] = useState({ student_id: '', category: 'academic', message: '' });
  const [asnForm, setAsnForm] = useState({
    title: '',
    batch_id: '',
    subject: '',
    due_date: '',
    max_marks: '10',
    description: '',
    attachment_url: '',
  });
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
      const [aRes, sRes, bRes] = await Promise.all([
        fetch('/api/staff?section=academics', { headers: headers(), credentials: 'same-origin' }),
        fetch('/api/staff?section=batch-students', { headers: headers(), credentials: 'same-origin' }),
        fetch('/api/staff?section=batches', { headers: headers(), credentials: 'same-origin' }),
      ]);
      const aJ = await aRes.json().catch(() => ({}));
      const sJ = await sRes.json().catch(() => ({}));
      const bJ = await bRes.json().catch(() => ({}));
      setData({
        assignments: aJ.assignments || [],
        submissions: aJ.submissions || [],
        doubts: aJ.doubts || [],
        feedback: aJ.feedback || [],
      });
      setStudents(sJ.students || []);
      setBatches(bJ.batches || []);
      const gradeMap: Record<string, { score: string; feedback: string; status: string }> = {};
      (aJ.submissions || []).forEach((sub: any) => {
        gradeMap[sub.id] = {
          score: sub.score === null || sub.score === undefined ? '' : String(sub.score),
          feedback: sub.feedback || '',
          status: sub.status === 'resubmit' ? 'resubmit' : 'reviewed',
        };
      });
      setGrades(gradeMap);
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    load();
  }, [load]);

  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'create-assignment', ...asnForm }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      setMsg('Assignment published.');
      setAsnForm({ title: '', batch_id: '', subject: '', due_date: '', max_marks: '10', description: '', attachment_url: '' });
      await load();
    } else {
      setMsg(j?.error || 'Could not create assignment.');
    }
  };

  const deleteAssignment = async (id: string) => {
    if (!window.confirm('Delete this assignment and its submissions?')) return;
    const res = await fetch(`/api/staff?type=assignment&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: headers(),
      credentials: 'same-origin',
    });
    if (res.ok) {
      setMsg('Assignment deleted.');
      await load();
    }
  };

  const saveGrade = async (subId: string) => {
    const g = grades[subId];
    if (!g) return;
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'grade-submission', id: subId, ...g }),
    });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? 'Submission grade saved.' : j?.error || 'Could not grade submission.');
    if (res.ok) await load();
  };

  const answerDoubt = async (id: string) => {
    const answer = answers[id] || '';
    if (!answer.trim()) return;
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'answer-doubt', id, answer }),
    });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? 'Doubt reply saved.' : j?.error || 'Could not save reply.');
    if (res.ok) {
      setAnswers((p) => ({ ...p, [id]: '' }));
      await load();
    }
  };

  const postFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'post-feedback', ...fbForm }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      setMsg('Feedback posted for student & parent portals.');
      setFbForm({ ...fbForm, message: '' });
      await load();
    } else {
      setMsg(j?.error || 'Could not post feedback.');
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
        <p className="text-sm text-muted-foreground">Publish homework, grade student submissions, answer doubts, and post academic remarks.</p>
      </div>

      {msg && <div className="rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-primary">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Create Assignment</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createAssignment} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label>Title *</Label>
                  <Input value={asnForm.title} onChange={(e) => setAsnForm({ ...asnForm, title: e.target.value })} required className="mt-1" />
                </div>
                <div>
                  <Label>Batch</Label>
                  <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={asnForm.batch_id} onChange={(e) => setAsnForm({ ...asnForm, batch_id: e.target.value })}>
                    <option value="">All batches (Superadmin)</option>
                    {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label>Subject</Label>
                  <Input value={asnForm.subject} onChange={(e) => setAsnForm({ ...asnForm, subject: e.target.value })} placeholder="Mathematics" className="mt-1" />
                </div>
                <div>
                  <Label>Due Date</Label>
                  <Input type="date" value={asnForm.due_date} onChange={(e) => setAsnForm({ ...asnForm, due_date: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>Max Marks</Label>
                  <Input type="number" min="1" value={asnForm.max_marks} onChange={(e) => setAsnForm({ ...asnForm, max_marks: e.target.value })} className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Instructions / Description</Label>
                <Textarea value={asnForm.description} onChange={(e) => setAsnForm({ ...asnForm, description: e.target.value })} rows={2} className="mt-1" />
              </div>
              <div>
                <Label>Attachment URL (optional)</Label>
                <Input value={asnForm.attachment_url} onChange={(e) => setAsnForm({ ...asnForm, attachment_url: e.target.value })} placeholder="https://... or /api/uploads/..." className="mt-1" />
              </div>
              <Button type="submit"><Plus className="h-4 w-4" /> Publish Assignment</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Published Assignments ({data.assignments.length})</CardTitle></CardHeader>
          <CardContent className="max-h-[380px] space-y-2.5 overflow-y-auto">
            {data.assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignments published yet.</p>
            ) : data.assignments.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-2 rounded-xl border p-3 text-xs">
                <div>
                  <p className="font-bold">{a.title}</p>
                  <p className="text-muted-foreground">
                    {[a.batch_name || 'All batches', a.subject, a.due_date ? `Due ${String(a.due_date).slice(0, 10)}` : ''].filter(Boolean).join(' · ')}
                  </p>
                  <p className="mt-1 font-semibold text-secondary">{a.submission_count || 0} submission(s) · {a.max_marks} marks</p>
                </div>
                <Button size="icon" variant="ghost" onClick={() => deleteAssignment(a.id)} aria-label="Delete assignment">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Post Teacher Feedback</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={postFeedback} className="space-y-3">
              <div>
                <Label>Student</Label>
                <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={fbForm.student_id} onChange={(e) => setFbForm({ ...fbForm, student_id: e.target.value })} required>
                  <option value="">Select student</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.class_label || 'SSC'})</option>)}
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
            {data.feedback.length > 0 && (
              <div className="max-h-48 space-y-2 overflow-y-auto border-t pt-3 text-xs">
                {data.feedback.slice(0, 10).map((f) => (
                  <div key={f.id} className="rounded-lg border p-2.5">
                    <p className="font-bold">{f.student_name} <span className="capitalize text-secondary">({f.category})</span></p>
                    <p className="text-muted-foreground">{f.message}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Submissions &amp; Grading ({data.submissions.length})</CardTitle></CardHeader>
          <CardContent className="max-h-[460px] space-y-3 overflow-y-auto">
            {data.submissions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignment submissions yet.</p>
            ) : data.submissions.map((sub) => (
              <div key={sub.id} className="space-y-2 rounded-xl border p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold">{sub.assignment_title} — {sub.student_name}</p>
                  <span className="rounded bg-muted px-2 py-0.5 font-semibold capitalize">{sub.status}</span>
                </div>
                <p className="text-muted-foreground">{sub.submission_text || sub.file_url || 'Submitted'}</p>
                <div className="grid gap-2 sm:grid-cols-4">
                  <Input
                    type="number"
                    min="0"
                    placeholder={`Score /${sub.max_marks || 10}`}
                    value={grades[sub.id]?.score ?? ''}
                    onChange={(e) => setGrades((p) => ({ ...p, [sub.id]: { ...(p[sub.id] || { score: '', feedback: '', status: 'reviewed' }), score: e.target.value } }))}
                    className="h-8 text-xs"
                  />
                  <select
                    value={grades[sub.id]?.status ?? 'reviewed'}
                    onChange={(e) => setGrades((p) => ({ ...p, [sub.id]: { ...(p[sub.id] || { score: '', feedback: '', status: 'reviewed' }), status: e.target.value } }))}
                    className="h-8 rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="reviewed">Reviewed</option>
                    <option value="resubmit">Resubmit</option>
                  </select>
                  <Input
                    placeholder="Feedback"
                    value={grades[sub.id]?.feedback ?? ''}
                    onChange={(e) => setGrades((p) => ({ ...p, [sub.id]: { ...(p[sub.id] || { score: '', feedback: '', status: 'reviewed' }), feedback: e.target.value } }))}
                    className="h-8 text-xs sm:col-span-2"
                  />
                </div>
                <Button size="sm" variant="outline" onClick={() => saveGrade(sub.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Save Grade
                </Button>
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
            <div key={d.id} className="space-y-2 rounded-xl border p-4">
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
