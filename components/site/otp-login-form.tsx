'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Smartphone,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/site/logo';

export function OtpLoginForm({
  portal: initialPortal = 'student',
  allowPortalSwitch = false,
  initialMode = 'password',
}: {
  portal?: 'student' | 'parent';
  allowPortalSwitch?: boolean;
  initialMode?: 'password' | 'otp' | 'reset';
}) {
  const router = useRouter();
  const [portal, setPortal] = useState<'student' | 'parent'>(initialPortal);
  const isParent = portal === 'parent';

  const [mode, setMode] = useState<'password' | 'otp' | 'reset'>(initialMode);
  const [otpSent, setOtpSent] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpLength, setOtpLength] = useState(6);
  const [maskedMobile, setMaskedMobile] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const cleanPhone = phone.replace(/\D/g, '').slice(-10);

  const resetFormState = (nextMode: 'password' | 'otp' | 'reset') => {
    setMode(nextMode);
    setOtpSent(false);
    setOtp('');
    setNewPassword('');
    setError('');
  };

  const switchPortal = (next: 'student' | 'parent') => {
    setPortal(next);
    setOtpSent(false);
    setOtp('');
    setPassword('');
    setNewPassword('');
    setError('');
  };

  const loginWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (cleanPhone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phone: cleanPhone, password, portal }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Invalid mobile number or password.');
        return;
      }
      router.replace(isParent ? '/parent/dashboard' : '/student/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const requestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    if (cleanPhone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phone: cleanPhone, portal }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not send OTP.');
        return;
      }
      setMaskedMobile(json.maskedMobile || `+91 ******${cleanPhone.slice(-4)}`);
      setOtpLength(Number(json.otpLength) >= 4 && Number(json.otpLength) <= 8 ? Number(json.otpLength) : 6);
      setCooldown(Number(json.resendInSeconds || 60));
      setOtpSent(true);
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = otp.replace(/\D/g, '');
    if (digits.length !== otpLength) {
      setError(`Enter the ${otpLength}-digit OTP.`);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phone: cleanPhone, otp: digits, portal }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Invalid OTP.');
        return;
      }
      router.replace(isParent ? '/parent/dashboard' : '/student/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = otp.replace(/\D/g, '');
    if (digits.length !== otpLength) {
      setError(`Enter the ${otpLength}-digit OTP.`);
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/otp/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phone: cleanPhone, otp: digits, newPassword, portal }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not reset password.');
        return;
      }
      router.replace(isParent ? '/parent/dashboard' : '/student/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const heading =
    mode === 'reset'
      ? 'Reset Password'
      : allowPortalSwitch
        ? 'Login'
        : isParent
          ? 'Parent Login'
          : 'Student Login';

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-primary to-slate-900 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" aria-label="Second School Classes">
            <Logo light />
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold text-white">{heading}</h1>
        </div>

        <Card className="border-white/10 shadow-2xl">
          <CardContent className="p-6">
            {allowPortalSwitch && (
              <div
                role="tablist"
                aria-label="Account type"
                className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={portal === 'student'}
                  onClick={() => switchPortal('student')}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-semibold transition-colors ${
                    portal === 'student'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <GraduationCap className="h-4 w-4" />
                  Student
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={portal === 'parent'}
                  onClick={() => switchPortal('parent')}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-semibold transition-colors ${
                    portal === 'parent'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  Parent
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
              >
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label htmlFor="mobile">Mobile Number</Label>
                <div className="mt-1.5 flex">
                  <span className="inline-flex items-center rounded-l-lg border border-r-0 bg-muted px-3 text-sm font-bold text-muted-foreground">
                    +91
                  </span>
                  <Input
                    id="mobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="10-digit number"
                    maxLength={10}
                    value={phone}
                    disabled={otpSent}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="rounded-l-none text-base tracking-wider"
                    required
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Login method">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'password'}
                    onClick={() => resetFormState('password')}
                    className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
                      mode === 'password'
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Password
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'otp'}
                    onClick={() => resetFormState('otp')}
                    className={`rounded-md py-1.5 text-xs font-bold transition-colors ${
                      mode === 'otp'
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    OTP
                  </button>
                </div>
              )}

              {mode === 'password' && (
                <form onSubmit={loginWithPassword} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        onClick={() => resetFormState('reset')}
                        className="text-xs font-semibold text-secondary hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative mt-1.5">
                      <Input
                        id="password"
                        type={showPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" size="lg" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                    Login
                  </Button>
                </form>
              )}

              {mode === 'otp' && !otpSent && (
                <form onSubmit={requestOtp}>
                  <Button type="submit" className="w-full" size="lg" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
                    Send OTP
                  </Button>
                </form>
              )}

              {mode === 'otp' && otpSent && (
                <form onSubmit={verifyOtp} className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>OTP sent to <strong className="text-foreground">{maskedMobile}</strong></span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                        setError('');
                      }}
                      className="font-semibold text-secondary hover:underline"
                    >
                      Change
                    </button>
                  </div>
                  <div>
                    <Label htmlFor="otp">{otpLength}-Digit OTP</Label>
                    <Input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder={'•'.repeat(otpLength)}
                      maxLength={otpLength}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, otpLength))}
                      className="mt-1.5 text-center text-lg font-extrabold tracking-[0.4em]"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" size="lg" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    Verify &amp; Login
                  </Button>
                  <div className="text-center">
                    <button
                      type="button"
                      disabled={cooldown > 0 || loading}
                      onClick={() => requestOtp()}
                      className="text-xs font-semibold text-secondary hover:underline disabled:text-muted-foreground"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}

              {mode === 'reset' && !otpSent && (
                <form onSubmit={requestOtp} className="space-y-3">
                  <Button type="submit" className="w-full" size="lg" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
                    Send OTP
                  </Button>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => resetFormState('password')}
                      className="text-xs font-semibold text-secondary hover:underline"
                    >
                      Back to Login
                    </button>
                  </div>
                </form>
              )}

              {mode === 'reset' && otpSent && (
                <form onSubmit={submitPasswordReset} className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>OTP sent to <strong className="text-foreground">{maskedMobile}</strong></span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                        setError('');
                      }}
                      className="font-semibold text-secondary hover:underline"
                    >
                      Change
                    </button>
                  </div>
                  <div>
                    <Label htmlFor="reset-otp">{otpLength}-Digit OTP</Label>
                    <Input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder={'•'.repeat(otpLength)}
                      maxLength={otpLength}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, otpLength))}
                      className="mt-1.5 text-center text-lg font-extrabold tracking-[0.4em]"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="new-password">New Password</Label>
                    <div className="relative mt-1.5">
                      <Input
                        id="new-password"
                        type={showPw ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Min 6 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" size="lg" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    Save Password &amp; Login
                  </Button>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      disabled={cooldown > 0 || loading}
                      onClick={() => requestOtp()}
                      className="font-semibold text-secondary hover:underline disabled:text-muted-foreground"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </button>
                    <button
                      type="button"
                      onClick={() => resetFormState('password')}
                      className="font-semibold text-muted-foreground hover:text-foreground"
                    >
                      Back to Login
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs">
              <Link href="/" className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" /> Home
              </Link>
              {allowPortalSwitch ? (
                <Link href="/register" className="font-semibold text-primary hover:underline">
                  Admission Form
                </Link>
              ) : (
                <Link
                  href={isParent ? '/login' : '/parent/login'}
                  className="font-semibold text-primary hover:underline"
                >
                  {isParent ? 'Student Login' : 'Parent Login'}
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
