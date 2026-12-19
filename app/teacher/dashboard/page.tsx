'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CalendarClock, MessageSquareMore, ClipboardCheck, Loader2 } from 'lucide-react';
import { getAdminToken } from '@/lib/admin-auth';

export default function TeacherOverviewPage() {
  const [data, setData] = useState<{ counts: any; batches: any[] } | null>(null);

  useEffect(() => {
    const t = getAdminToken();
    fetch('/api/staff?section=overview', {
      headers: t ? { Authorization: `Bearer ${t}` } : {},
      credentials: 'same-origin',
    })
      .then((r) => r.json())
      .then((j) => setData({ counts: j.counts || {}, batches: j.batches || [] }))
      .catch(() => setData({ counts: {}, batches: [] }));
  }, []);

  if (!data) {
    return <div className="flex justify-center py-16"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-primary">Faculty Overview</h1>
        <p className="text-sm text-muted-foreground">Manage your assigned batches, attendance, uploads, tests, and student doubts.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="flex items-center justify-between p-5"><div><p className="text-xs text-muted-foreground">Assigned Batches</p><p className="text-2xl font-extrabold">{data.batches.length}</p></div><CalendarClock className="h-6 w-6 text-secondary" /></CardContent></Card>
        <Card><CardContent className="flex items-center justify-between p-5"><div><p className="text-xs text-muted-foreground">Open Doubts</p><p className="text-2xl font-extrabold">{data.counts.open_doubts ?? 0}</p></div><MessageSquareMore className="h-6 w-6 text-secondary" /></CardContent></Card>
        <Card><CardContent className="flex items-center justify-between p-5"><div><p className="text-xs text-muted-foreground">Test Submissions</p><p className="text-2xl font-extrabold">{data.counts.test_submissions ?? 0}</p></div><ClipboardCheck className="h-6 w-6 text-secondary" /></CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Your Assigned Batches</CardTitle></CardHeader>
        <CardContent>
          {data.batches.length === 0 ? (
            <p className="text-sm text-muted-foreground">No batches assigned yet. Ask the Superadmin to allocate batches to your account.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.batches.map((b) => (
                <div key={b.id} className="rounded-xl border p-4">
                  <p className="font-extrabold">{b.name}</p>
                  <p className="text-xs text-muted-foreground">{b.class_label} · {b.mode.toUpperCase()}</p>
                  <p className="mt-1 text-xs font-semibold text-secondary">{b.student_count ?? 0} students</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
