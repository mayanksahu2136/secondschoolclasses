'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Loader2,
  Plus,
  Search,
  UserCheck,
  UserX,
  Trash2,
  Eye,
  KeyRound,
  BookOpen,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { getAdminToken } from '@/lib/admin-auth';
import { toast } from 'sonner';

function authHeaders() {
  const token = getAdminToken();
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [approvalFilter, setApprovalFilter] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({
    full_name: '',
    email: '',
    phone: '',
    guardian_name: '',
    guardian_phone: '',
    roll_number: '',
    batch_id: '',
    approval_status: 'approved',
    class_label: '',
    address: '',
    password: '',
    notes: '',
  });

  const [detail, setDetail] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetPw, setResetPw] = useState('');
  const [enrollCourseId, setEnrollCourseId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (approvalFilter !== 'all') qs.set('approval_status', approvalFilter);
      const [res, batchRes] = await Promise.all([
        fetch(`/api/admin/students?${qs.toString()}`, {
          headers: authHeaders(),
          credentials: 'same-origin',
        }),
        fetch('/api/staff?section=batches', {
          headers: authHeaders(),
          credentials: 'same-origin',
        }),
      ]);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to load students');
      setStudents(json.students || []);
      const bJson = await batchRes.json().catch(() => ({}));
      if (Array.isArray(bJson.batches)) setBatches(bJson.batches);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, approvalFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setResetPw('');
    setEnrollCourseId('');
    try {
      const res = await fetch(`/api/admin/students?id=${encodeURIComponent(id)}`, {
        headers: authHeaders(),
        credentials: 'same-origin',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to load student');
      setDetail(json);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setDetailLoading(false);
    }
  };

  const createStudent = async () => {
    const cleanPhone = newStudent.phone.replace(/\D/g, '').slice(-10);
    if (!newStudent.full_name.trim() || (!cleanPhone && !newStudent.email.trim())) {
      toast.error('Full name and at least a mobile number or email are required');
      return;
    }
    if (newStudent.password && newStudent.password.length < 6) {
      toast.error('Password must be at least 6 characters if provided');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...newStudent,
        email:
          newStudent.email.trim() ||
          `student-${cleanPhone || Date.now()}@ssc.local`,
        batch_id: newStudent.batch_id || null,
        password: newStudent.password || undefined,
      };
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to create student');
      toast.success('Student account created');
      setCreateOpen(false);
      setNewStudent({
        full_name: '',
        email: '',
        phone: '',
        guardian_name: '',
        guardian_phone: '',
        roll_number: '',
        batch_id: '',
        approval_status: 'approved',
        class_label: '',
        address: '',
        password: '',
        notes: '',
      });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Creation failed');
    } finally {
      setSaving(false);
    }
  };

  const saveStudent = async () => {
    if (!detail?.student) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: authHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({
          id: detail.student.id,
          full_name: detail.student.full_name,
          phone: detail.student.phone,
          guardian_name: detail.student.guardian_name || '',
          guardian_phone: detail.student.guardian_phone || '',
          roll_number: detail.student.roll_number || '',
          batch_id: detail.student.batch_id || null,
          approval_status: detail.student.approval_status || 'approved',
          class_label: detail.student.class_label,
          address: detail.student.address || '',
          status: detail.student.status,
          notes: detail.student.notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Save failed');
      toast.success('Student updated');
      load();
      openDetail(detail.student.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (s: any) => {
    const nextStatus = s.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: authHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({ id: s.id, status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Status change failed');
      toast.success(`Student marked ${nextStatus}`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const resetPassword = async () => {
    if (!detail?.student || resetPw.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: authHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({
          id: detail.student.id,
          action: 'reset-password',
          newPassword: resetPw,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Reset failed');
      toast.success('Student password reset');
      setResetPw('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setSaving(false);
    }
  };

  const assignCourse = async () => {
    if (!detail?.student || !enrollCourseId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'enroll',
          student_id: detail.student.id,
          course_id: enrollCourseId,
          status: 'active',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Enrollment failed');
      toast.success('Course assigned');
      setEnrollCourseId('');
      openDetail(detail.student.id);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Enrollment failed');
    } finally {
      setSaving(false);
    }
  };

  const removeEnrollment = async (enrollmentId: string) => {
    try {
      const res = await fetch(`/api/admin/students?enrollmentId=${encodeURIComponent(enrollmentId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
        credentials: 'same-origin',
      });
      if (!res.ok) throw new Error('Failed to remove enrollment');
      toast.success('Enrollment removed');
      if (detail?.student) openDetail(detail.student.id);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const deleteStudent = async (id: string) => {
    if (!window.confirm('Delete this student account permanently? Consider deactivating instead if history should be retained.')) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/students?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
        credentials: 'same-origin',
      });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Student deleted');
      setDetail(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold">Student Management</h1>
          <p className="text-sm text-muted-foreground">{students.length} registered student(s)</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Add Student
        </Button>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, class…"
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:w-[150px]" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
            <SelectItem value="active">Active Only</SelectItem>
            <SelectItem value="inactive">Inactive Only</SelectItem>
          </SelectContent>
        </Select>
        <Select value={approvalFilter} onValueChange={setApprovalFilter}>
          <SelectTrigger className="sm:w-[155px]" aria-label="Filter by approval">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Approvals</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="mt-5">
        <CardContent className="pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
            </div>
          ) : students.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">No students match your filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Class &amp; Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Activity</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <p className="font-bold">{s.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.roll_number ? `Roll ${s.roll_number} · ` : ''}{s.email}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs">
                        <p>{s.class_label || '—'}{s.batch_name ? ` · ${s.batch_name}` : ''}</p>
                        <p className="text-muted-foreground">
                          {s.phone || 'No mobile'}{s.guardian_phone ? ` (G: ${s.guardian_phone})` : ''}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant={s.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                            {s.status}
                          </Badge>
                          {s.approval_status && s.approval_status !== 'approved' && (
                            <Badge variant="outline" className="capitalize">
                              {s.approval_status}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {s.enrollment_count} course(s) · {s.attempt_count} test(s)
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openDetail(s.id)} aria-label="View details">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleStatus(s)}
                            aria-label={s.status === 'active' ? 'Deactivate' : 'Activate'}
                          >
                            {s.status === 'active' ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => deleteStudent(s.id)}
                            aria-label="Delete student"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Student Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Student Account</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Full Name *</Label>
              <Input
                value={newStudent.full_name}
                onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Student Mobile (10-digit OTP Login)</Label>
              <Input
                value={newStudent.phone}
                onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                placeholder="98XXXXXXXX"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Email (optional if mobile given)</Label>
              <Input
                type="email"
                value={newStudent.email}
                onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Guardian Name</Label>
              <Input
                value={newStudent.guardian_name}
                onChange={(e) => setNewStudent({ ...newStudent, guardian_name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Guardian Mobile (Parent OTP Login)</Label>
              <Input
                value={newStudent.guardian_phone}
                onChange={(e) => setNewStudent({ ...newStudent, guardian_phone: e.target.value })}
                placeholder="98XXXXXXXX"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Class</Label>
              <Input
                value={newStudent.class_label}
                onChange={(e) => setNewStudent({ ...newStudent, class_label: e.target.value })}
                placeholder="Class 10"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Roll Number</Label>
              <Input
                value={newStudent.roll_number}
                onChange={(e) => setNewStudent({ ...newStudent, roll_number: e.target.value })}
                placeholder="SSC-101"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Assign Batch</Label>
              <select
                value={newStudent.batch_id}
                onChange={(e) => setNewStudent({ ...newStudent, batch_id: e.target.value })}
                className="mt-1 flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">No batch yet</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} {b.class_label ? `(${b.class_label})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Approval Status</Label>
              <select
                value={newStudent.approval_status}
                onChange={(e) => setNewStudent({ ...newStudent, approval_status: e.target.value })}
                className="mt-1 flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label>Address</Label>
              <Input
                value={newStudent.address}
                onChange={(e) => setNewStudent({ ...newStudent, address: e.target.value })}
                className="mt-1"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Optional Legacy Password (leave blank for OTP-only)</Label>
              <Input
                type="password"
                value={newStudent.password}
                onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
                placeholder="Min 6 chars (optional)"
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={createStudent} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Create Student
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Student Detail / Manage Dialog */}
      <Dialog open={detailLoading || !!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Student Details &amp; Access</DialogTitle>
          </DialogHeader>
          {detailLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : detail?.student ? (
            <div className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Full Name</Label>
                  <Input
                    value={detail.student.full_name}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, full_name: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input value={detail.student.email} disabled className="mt-1 bg-muted" />
                </div>
                <div>
                  <Label>Phone (OTP Login Mobile)</Label>
                  <Input
                    value={detail.student.phone || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, phone: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Class</Label>
                  <Input
                    value={detail.student.class_label || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, class_label: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Guardian Name</Label>
                  <Input
                    value={detail.student.guardian_name || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, guardian_name: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Guardian Mobile (Parent OTP)</Label>
                  <Input
                    value={detail.student.guardian_phone || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, guardian_phone: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Roll Number</Label>
                  <Input
                    value={detail.student.roll_number || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, roll_number: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Assigned Batch</Label>
                  <select
                    value={detail.student.batch_id || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, batch_id: e.target.value || null } })
                    }
                    className="mt-1 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {(detail.batches || batches || []).map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name} {b.class_label ? `(${b.class_label})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Approval Status</Label>
                  <select
                    value={detail.student.approval_status || 'approved'}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, approval_status: e.target.value } })
                    }
                    className="mt-1 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <Label>Account Status</Label>
                  <select
                    value={detail.student.status}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, status: e.target.value } })
                    }
                    className="mt-1 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive (Blocked)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <Label>Address</Label>
                  <Input
                    value={detail.student.address || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, address: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Registered On</Label>
                  <Input
                    value={new Date(detail.student.created_at).toLocaleString('en-IN')}
                    disabled
                    className="mt-1 bg-muted"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Admin Notes</Label>
                  <Textarea
                    rows={2}
                    value={detail.student.notes || ''}
                    onChange={(e) =>
                      setDetail({ ...detail, student: { ...detail.student, notes: e.target.value } })
                    }
                    className="mt-1"
                  />
                </div>
              </div>
              <Button onClick={saveStudent} disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Student Info
              </Button>

              {/* Enrollments */}
              <div className="border-t pt-4">
                <h3 className="flex items-center gap-2 text-sm font-extrabold">
                  <BookOpen className="h-4 w-4 text-secondary" /> Enrolled Courses
                </h3>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <select
                    value={enrollCourseId}
                    onChange={(e) => setEnrollCourseId(e.target.value)}
                    className="flex h-10 flex-1 rounded-lg border border-input bg-white px-3 text-sm"
                  >
                    <option value="">Select a course to assign…</option>
                    {(detail.courses || []).map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.grades})
                      </option>
                    ))}
                  </select>
                  <Button variant="outline" onClick={assignCourse} disabled={!enrollCourseId || saving}>
                    Assign Course
                  </Button>
                </div>
                <div className="mt-3 space-y-2">
                  {(detail.enrollments || []).map((en: any) => (
                    <div key={en.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                      <div>
                        <p className="font-bold">{en.course_title}</p>
                        <p className="text-muted-foreground">
                          Enrolled {new Date(en.enrolled_at).toLocaleDateString('en-IN')} · {en.status}
                        </p>
                      </div>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => removeEnrollment(en.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                  {(!detail.enrollments || detail.enrollments.length === 0) && (
                    <p className="text-xs text-muted-foreground">No courses assigned yet.</p>
                  )}
                </div>
              </div>

              {/* Test Attempts */}
              <div className="border-t pt-4">
                <h3 className="text-sm font-extrabold">Test Attempts &amp; Results</h3>
                <div className="mt-2 space-y-2">
                  {(detail.attempts || []).map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                      <div>
                        <p className="font-bold">{a.test_title}</p>
                        <p className="text-muted-foreground">
                          {new Date(a.created_at).toLocaleString('en-IN')} · {a.status}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {a.status === 'submitted' ? `${a.score}/${a.total_marks} (${Math.round(a.percentage)}%)` : a.status}
                      </Badge>
                    </div>
                  ))}
                  {(!detail.attempts || detail.attempts.length === 0) && (
                    <p className="text-xs text-muted-foreground">No test attempts recorded.</p>
                  )}
                </div>
              </div>

              {/* Password reset */}
              <div className="border-t pt-4">
                <h3 className="flex items-center gap-2 text-sm font-extrabold">
                  <KeyRound className="h-4 w-4 text-secondary" /> Reset Student Password
                </h3>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <Input
                    type="password"
                    value={resetPw}
                    onChange={(e) => setResetPw(e.target.value)}
                    placeholder="New temporary password (min 6 chars)"
                    className="flex-1"
                  />
                  <Button variant="outline" onClick={resetPassword} disabled={saving}>
                    Set Password
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
