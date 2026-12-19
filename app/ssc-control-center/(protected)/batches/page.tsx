'use client';

import { ResourceManager, type FieldDef } from '@/components/admin/resource-manager';

const BATCH_FIELDS: FieldDef[] = [
  { key: 'name', label: 'Batch Name', type: 'text', required: true },
  { key: 'code', label: 'Batch Code', type: 'text' },
  { key: 'class_label', label: 'Class (e.g. Class 10)', type: 'text' },
  { key: 'mode', label: 'Mode', type: 'select', options: ['offline', 'online', 'hybrid'] },
  { key: 'start_date', label: 'Start Date (YYYY-MM-DD)', type: 'text', hideInTable: true },
  { key: 'schedule_text', label: 'Schedule Summary', type: 'text', hideInTable: true },
  { key: 'capacity', label: 'Seat Capacity', type: 'number', hideInTable: true },
  { key: 'is_upcoming', label: 'Feature as Upcoming', type: 'boolean', defaultBool: true },
  { key: 'status', label: 'Status', type: 'select', options: ['active', 'upcoming', 'completed', 'archived'] },
];

export default function BatchesAdminPage() {
  return (
    <div className="space-y-8">
      <ResourceManager
        table="batches"
        title="Batches & Cohorts"
        fields={BATCH_FIELDS}
        defaultOrder="created_at"
        createButtonLabel="Add Batch"
      />
      <TimetableManagerSection />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { adminCrud } from '@/lib/admin-crud';
import { getAdminToken } from '@/lib/admin-auth';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';

function TimetableManagerSection() {
  const [batches, setBatches] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [form, setForm] = useState({
    batch_id: '',
    subject: '',
    day_of_week: 'Monday',
    start_time: '16:00',
    end_time: '17:30',
    room_or_link: '',
    mode: 'offline',
  });

  const load = async () => {
    const t = getAdminToken();
    const res = await fetch('/api/staff?section=batches', {
      headers: t ? { Authorization: `Bearer ${t}` } : {},
      credentials: 'same-origin',
    });
    const j = await res.json().catch(() => ({}));
    setBatches(j.batches || []);
    setEntries(j.timetable || []);
    if (!form.batch_id && j.batches?.[0]?.id) setForm((p) => ({ ...p, batch_id: j.batches[0].id }));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.batch_id || !form.subject) return;
    await adminCrud({ operation: 'insert', table: 'timetable_entries', data: form });
    setForm((p) => ({ ...p, subject: '', room_or_link: '' }));
    await load();
  };

  const removeSlot = async (id: string) => {
    await adminCrud({ operation: 'delete', table: 'timetable_entries', id });
    await load();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <CalendarClock className="h-5 w-5 text-secondary" /> Weekly Timetable
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={addSlot} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label>Batch</Label>
            <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={form.batch_id} onChange={(e) => setForm({ ...form, batch_id: e.target.value })} required>
              <option value="">Select batch</option>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div><Label>Subject</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required className="mt-1" /></div>
          <div>
            <Label>Day</Label>
            <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}>
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Start</Label><Input value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="mt-1" /></div>
            <div><Label>End</Label><Input value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="mt-1" /></div>
          </div>
          <div><Label>Room / Meet Link</Label><Input value={form.room_or_link} onChange={(e) => setForm({ ...form, room_or_link: e.target.value })} className="mt-1" /></div>
          <div>
            <Label>Mode</Label>
            <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="offline">Offline</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={!form.batch_id}><Plus className="h-4 w-4" /> Add Slot</Button>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Batch</th>
                <th className="py-2 pr-3">Day</th>
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">Subject</th>
                <th className="py-2 pr-3">Room/Link</th>
                <th className="py-2 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {entries.map((slot) => (
                <tr key={slot.id}>
                  <td className="py-2 pr-3 font-semibold">{slot.batch_name}</td>
                  <td className="py-2 pr-3">{slot.day_of_week}</td>
                  <td className="py-2 pr-3">{slot.start_time} – {slot.end_time}</td>
                  <td className="py-2 pr-3 font-bold">{slot.subject}</td>
                  <td className="py-2 pr-3 text-xs text-muted-foreground">{slot.room_or_link || '—'}</td>
                  <td className="py-2 text-right">
                    <Button size="icon" variant="ghost" onClick={() => removeSlot(slot.id)} aria-label="Remove slot">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">No timetable entries added yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
