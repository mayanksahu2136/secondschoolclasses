'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, User, KeyRound, CheckCircle2, Save } from 'lucide-react';
import { apiAuthGet, apiAuth, clearStudentToken, getStudentToken } from '@/components/student/auth-forms';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<{
    email: string;
    name: string;
    phone: string;
    classLabel: string;
    address: string;
    rollNumber: string;
    batchName: string;
    guardianName: string;
    guardianPhone: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const student = await apiAuthGet(getStudentToken());
      if (student) {
        setUser({
          email: student.email || '',
          name: student.full_name || '',
          phone: student.phone || '',
          classLabel: student.class_label || '',
          address: student.address || '',
          rollNumber: student.roll_number || '',
          batchName: student.batch_name || '',
          guardianName: student.guardian_name || '',
          guardianPhone: student.guardian_phone || '',
        });
      } else {
        clearStudentToken();
        router.replace('/login');
      }
      setLoading(false);
    };
    load();
  }, [router]);

  const saveProfile = async () => {
    if (!user) return;
    setProfileMsg('');
    setProfileErr('');
    if (user.name.trim().length < 2) {
      setProfileErr('Full name must be at least 2 characters.');
      return;
    }
    setProfileSaving(true);
    try {
      await apiAuth('update-profile', {
        fullName: user.name,
        classLabel: user.classLabel,
        address: user.address,
      });
      setProfileMsg('Profile updated.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Profile update failed.');
    } finally {
      setProfileSaving(false);
    }
  };

  const changePassword = async () => {
    setPwMessage('');
    setPwError('');
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      const token = getStudentToken();
      await apiAuth('change-password', {
        ...(token ? { token } : {}),
        currentPassword,
        newPassword,
      });
      setPwMessage('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Password update failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading profile…</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold">My Profile</h1>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/8">
              <User className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="text-lg font-extrabold">{user?.name || 'Student'}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="prof-name">Full Name</Label>
              <Input
                id="prof-name"
                value={user?.name || ''}
                onChange={(e) => user && setUser({ ...user, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-phone">Registered Login Mobile</Label>
              <Input
                id="prof-phone"
                value={user?.phone || ''}
                disabled
                className="bg-muted"
              />
              <p className="text-[11px] text-muted-foreground">Contact the SSC office to update your login mobile.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-class">Class</Label>
              <Input
                id="prof-class"
                value={user?.classLabel || ''}
                onChange={(e) => user && setUser({ ...user, classLabel: e.target.value })}
                placeholder="e.g. Class 10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-roll">Roll Number</Label>
              <Input id="prof-roll" value={user?.rollNumber || '—'} disabled className="bg-muted" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-batch">Assigned Batch</Label>
              <Input id="prof-batch" value={user?.batchName || 'Pending allocation'} disabled className="bg-muted" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="prof-address">Address</Label>
              <Input
                id="prof-address"
                value={user?.address || ''}
                onChange={(e) => user && setUser({ ...user, address: e.target.value })}
                placeholder="Your city / street address"
              />
            </div>
            {(user?.guardianName || user?.guardianPhone) && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Registered Guardian</Label>
                <Input
                  value={[user?.guardianName, user?.guardianPhone].filter(Boolean).join(' · ')}
                  disabled
                  className="bg-muted"
                />
              </div>
            )}
          </div>

          {profileErr && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
              {profileErr}
            </p>
          )}
          {profileMsg && (
            <p className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm font-medium text-success">
              <CheckCircle2 className="h-4 w-4" /> {profileMsg}
            </p>
          )}
          <Button onClick={saveProfile} disabled={profileSaving}>
            {profileSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <KeyRound className="h-5 w-5 text-secondary" /> Change Password
          </h2>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="current-password">Current Password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Verify it's you"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>
            {pwError && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
                {pwError}
              </p>
            )}
            {pwMessage && (
              <p className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm font-medium text-success">
                <CheckCircle2 className="h-4 w-4" /> {pwMessage}
              </p>
            )}
            <Button onClick={changePassword} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              Update Password
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
