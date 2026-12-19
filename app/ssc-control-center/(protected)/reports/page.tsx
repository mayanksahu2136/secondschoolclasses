'use client';

import { useState } from 'react';
import { BarChart3, Download, Bell, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { getAdminToken } from '@/lib/admin-auth';

export default function ReportsAndBackupPage() {
  const [downloading, setDownloading] = useState(false);
  const [notif, setNotif] = useState({ recipient_type: 'all', title: '', body: '' });
  const [msg, setMsg] = useState('');

  const headers = (): Record<string, string> => {
    const t = getAdminToken();
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  };

  const downloadBackup = async () => {
    setDownloading(true);
    setMsg('');
    try {
      const res = await fetch('/api/staff?section=backup-export', { headers: headers(), credentials: 'same-origin' });
      const j = await res.json();
      if (!res.ok) throw new Error(j?.error || 'Export failed');
      const blob = new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ssc-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg('Safe JSON snapshot downloaded (password hashes excluded).');
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setDownloading(false);
    }
  };

  const sendNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: headers(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'send-notification', ...notif }),
    });
    if (res.ok) {
      setMsg('Notification dispatched.');
      setNotif({ recipient_type: 'all', title: '', body: '' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary">
          <BarChart3 className="h-6 w-6 text-secondary" /> Reports, Notifications &amp; Backup
        </h1>
        <p className="text-sm text-muted-foreground">Broadcast announcements/notifications and export safe JSON backups of your coaching data.</p>
      </div>

      {msg && <div className="rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold text-primary">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Bell className="h-4 w-4 text-secondary" /> Broadcast Notification</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={sendNotif} className="space-y-3">
              <div>
                <Label>Audience</Label>
                <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={notif.recipient_type} onChange={(e) => setNotif({ ...notif, recipient_type: e.target.value })}>
                  <option value="all">Everyone (Students + Parents + Teachers)</option>
                  <option value="student">All Students</option>
                  <option value="parent">All Parents</option>
                  <option value="teacher">All Teachers</option>
                </select>
              </div>
              <div><Label>Title</Label><Input value={notif.title} onChange={(e) => setNotif({ ...notif, title: e.target.value })} required className="mt-1" /></div>
              <div><Label>Message</Label><Textarea value={notif.body} onChange={(e) => setNotif({ ...notif, body: e.target.value })} rows={3} className="mt-1" /></div>
              <Button type="submit"><Send className="h-4 w-4" /> Send Notification</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Download className="h-4 w-4 text-secondary" /> Safe Database Snapshot</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Downloads all courses, batches, hero slides, enquiries, tests, fees, attendance, parents, and student profiles as a structured JSON archive. Password hashes, OTP secrets, and session tokens are automatically excluded.
            </p>
            <Button onClick={downloadBackup} disabled={downloading}>
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download JSON Backup
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
