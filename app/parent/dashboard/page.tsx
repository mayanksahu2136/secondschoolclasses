'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LogOut,
  Users,
  CheckSquare,
  ClipboardCheck,
  IndianRupee,
  Megaphone,
  Bell,
  MessageSquareMore,
  Printer,
  Loader2,
  BookOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Logo } from '@/components/site/logo';

export default function ParentDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<any | null>(null);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async (childId?: string) => {
    try {
      const qs = childId ? `?studentId=${encodeURIComponent(childId)}` : '';
      const res = await fetch(`/api/parent${qs}`, { credentials: 'same-origin' });
      if (res.status === 401) {
        router.replace('/parent/login');
        return;
      }
      const j = await res.json();
      if (!res.ok) throw new Error(j?.error || 'Could not load parent dashboard');
      setData(j);
      if (j.selectedChild?.id) setSelectedChildId(j.selectedChild.id);
    } catch (e: any) {
      setError(e.message);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const markNotifRead = async (id: string) => {
    await fetch('/api/parent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'mark-notification-read', id }),
    }).catch(() => {});
    await load(selectedChildId || undefined);
  };

  const logout = async () => {
    await fetch('/api/parent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'logout' }),
    }).catch(() => {});
    router.replace('/parent/login');
    router.refresh();
  };

  if (error) {
    return <main className="p-8 text-center text-sm text-destructive">{error}</main>;
  }
  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" /> Loading Parent Dashboard…
      </main>
    );
  }

  const child = data.selectedChild;
  const summary = data.summary || {};
  const chartData = (data.attempts || [])
    .filter((a: any) => a.status === 'submitted')
    .slice(0, 8)
    .reverse()
    .map((a: any) => ({
      name: (a.test_title || 'Test').slice(0, 14),
      score: Number(a.percentage || 0),
    }));

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-20 border-b bg-slate-950 text-white print:hidden">
        <div className="container-wide flex h-16 items-center justify-between gap-3">
          <Link href="/" className="shrink-0">
            <Logo light />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="outlineLight" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> <span className="hidden sm:inline">Print Report</span>
            </Button>
            <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 hover:text-white" onClick={logout}>
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container-wide space-y-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Parent Progress Portal</p>
            <h1 className="text-2xl font-extrabold text-primary">Welcome, {data.parent?.full_name}</h1>
          </div>
          {(data.children || []).length > 1 && (
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <select
                aria-label="Select child"
                value={selectedChildId}
                onChange={(e) => load(e.target.value)}
                className="h-10 rounded-lg border bg-card px-3 text-sm font-bold"
              >
                {data.children.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.class_label || 'SSC'})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {!child ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No student profile is currently linked to your mobile number. Please contact the Second School Classes office.
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="border-primary/15 bg-gradient-to-r from-primary to-slate-900 text-white">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
                <div>
                  <Badge className="mb-2 bg-amber-400 text-slate-950 hover:bg-amber-400">
                    {child.class_label || 'Student'}
                  </Badge>
                  <h2 className="text-2xl font-extrabold">{child.full_name}</h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Roll: {child.roll_number || '—'} · Batch: {child.batch_name || 'Pending allocation'} · Mode: {child.batch_mode || '—'}
                  </p>
                </div>
                {child.schedule_text && (
                  <p className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-amber-200">
                    Schedule: {child.schedule_text}
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card><CardContent className="flex items-center justify-between p-5"><div><p className="text-xs text-muted-foreground">Attendance</p><p className="text-2xl font-extrabold text-primary">{summary.attendancePct ?? 0}%</p><p className="text-[11px] text-muted-foreground">{summary.presentCount ?? 0}/{summary.totalClassesRecorded ?? 0} days</p></div><CheckSquare className="h-6 w-6 text-success" /></CardContent></Card>
              <Card><CardContent className="flex items-center justify-between p-5"><div><p className="text-xs text-muted-foreground">Average Score</p><p className="text-2xl font-extrabold text-primary">{summary.avgScorePct ?? 0}%</p><p className="text-[11px] text-muted-foreground">{summary.testsCompleted ?? 0} tests taken</p></div><ClipboardCheck className="h-6 w-6 text-secondary" /></CardContent></Card>
              <Card><CardContent className="flex items-center justify-between p-5"><div><p className="text-xs text-muted-foreground">Fees Paid</p><p className="text-2xl font-extrabold text-success">₹{Number(summary.totalPaid || 0).toLocaleString('en-IN')}</p></div><IndianRupee className="h-6 w-6 text-success" /></CardContent></Card>
              <Card><CardContent className="flex items-center justify-between p-5"><div><p className="text-xs text-muted-foreground">Pending Dues</p><p className="text-2xl font-extrabold text-amber-600">₹{Number(summary.pendingFees || 0).toLocaleString('en-IN')}</p></div><IndianRupee className="h-6 w-6 text-amber-500" /></CardContent></Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="text-base">Test Performance Trend (%)</CardTitle></CardHeader>
                <CardContent className="h-64">
                  {chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No submitted tests yet.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="score" fill="#2563eb" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><BookOpen className="h-4 w-4 text-secondary" /> Enrolled Courses &amp; Recent Results</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(data.enrollments || []).map((e: any) => (
                      <Badge key={e.id} variant="secondary">{e.course_title} · {e.status}</Badge>
                    ))}
                    {(data.enrollments || []).length === 0 && <p className="text-xs text-muted-foreground">No courses assigned yet.</p>}
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {(data.attempts || []).slice(0, 6).map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                        <div>
                          <p className="font-bold">{a.test_title}</p>
                          <p className="text-muted-foreground">{a.subject}</p>
                        </div>
                        <span className="font-extrabold text-primary">{a.score}/{a.total_marks} ({a.percentage}%)</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="text-base">Fee Status &amp; Payment History</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                  {(data.fees || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No fee invoices posted yet.</p>
                  ) : (
                    <table className="w-full min-w-[420px] text-left text-xs">
                      <thead className="border-b uppercase text-muted-foreground">
                        <tr><th className="py-2 pr-2">Title</th><th className="py-2 pr-2">Due</th><th className="py-2 pr-2">Paid</th><th className="py-2 pr-2">Receipt</th><th className="py-2">Status</th></tr>
                      </thead>
                      <tbody className="divide-y">
                        {data.fees.map((f: any) => (
                          <tr key={f.id}>
                            <td className="py-2 pr-2">
                              <p className="font-bold">{f.title}</p>
                              {f.due_date && <p className="text-[10px] text-muted-foreground">Due {String(f.due_date).slice(0, 10)}</p>}
                            </td>
                            <td className="py-2 pr-2">₹{Number(f.amount_due).toLocaleString('en-IN')}</td>
                            <td className="py-2 pr-2 text-success font-semibold">₹{Number(f.amount_paid).toLocaleString('en-IN')}</td>
                            <td className="py-2 pr-2 text-muted-foreground">{f.receipt_no || '—'}{f.payment_method ? ` (${f.payment_method})` : ''}</td>
                            <td className="py-2 capitalize">{f.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><MessageSquareMore className="h-4 w-4 text-secondary" /> Teacher Feedback</CardTitle></CardHeader>
                <CardContent className="space-y-3 max-h-60 overflow-y-auto">
                  {(data.feedback || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No teacher feedback posted yet.</p>
                  ) : data.feedback.map((f: any) => (
                    <div key={f.id} className="rounded-xl border p-3 text-xs">
                      <div className="flex justify-between gap-2 font-bold">
                        <span className="capitalize text-secondary">{f.category}</span>
                        <span className="text-muted-foreground">{f.teacher_name}</span>
                      </div>
                      <p className="mt-1 text-foreground">{f.message}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Megaphone className="h-4 w-4 text-secondary" /> Announcements &amp; Upcoming Tests</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {(data.announcements || []).map((a: any) => (
                    <div key={a.id} className="rounded-lg border-l-2 border-secondary bg-muted/40 p-2.5">
                      <p className="font-bold">{a.title}</p>
                      <p className="text-muted-foreground">{a.body}</p>
                    </div>
                  ))}
                  {(data.upcomingTests || []).map((t: any) => (
                    <div key={t.id} className="flex justify-between rounded-lg border px-3 py-2">
                      <span className="font-semibold">{t.title}</span>
                      <span className="text-muted-foreground">{t.duration_minutes} mins · {t.total_marks} marks</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Bell className="h-4 w-4 text-secondary" /> Notifications</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {(data.notifications || []).length === 0 ? (
                    <p className="text-muted-foreground">No new notifications.</p>
                  ) : data.notifications.map((n: any) => (
                    <div key={n.id} className="flex items-start justify-between gap-2 rounded-lg border p-2.5">
                      <div>
                        <p className="font-bold">{n.title}</p>
                        <p className="text-muted-foreground">{n.body}</p>
                      </div>
                      {!n.is_read && n.recipient_type === 'parent' && (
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
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><CheckSquare className="h-4 w-4 text-success" /> Recent Attendance History</CardTitle></CardHeader>
              <CardContent className="max-h-60 space-y-1.5 overflow-y-auto text-xs">
                {(data.attendance || []).length === 0 ? (
                  <p className="text-muted-foreground">No attendance records marked yet.</p>
                ) : data.attendance.slice(0, 20).map((r: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border px-3 py-2">
                    <span>{new Date(r.attendance_date).toLocaleDateString('en-IN')}{r.remarks ? ` · ${r.remarks}` : ''}</span>
                    <span className={`font-bold capitalize ${r.status === 'present' ? 'text-success' : r.status === 'absent' ? 'text-destructive' : 'text-amber-600'}`}>{r.status}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
