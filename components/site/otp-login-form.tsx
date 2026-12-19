'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, ShieldCheck, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/site/logo';

export function OtpLoginForm({ portal }: { portal: 'student' | 'parent' }) {
  const router = useRouter();
  const isParent = portal === 'parent';

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [maskedMobile, setMaskedMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const cleanPhone = phone.replace(/\D/g, '').slice(-10);

  const requestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setInfo('');
    if (cleanPhone.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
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
        setError(json?.error || 'Could not send OTP. Please try again.');
        return;
      }
      setMaskedMobile(json.maskedMobile || `+91 ******${cleanPhone.slice(-4)}`);
      setCooldown(Number(json.resendInSeconds || 60));
      setStep('otp');
      setInfo(`A 6-digit verification code has been sent to ${json.maskedMobile || 'your registered mobile'}.`);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = otp.replace(/\D/g, '');
    if (digits.length !== 6) {
      setError('Enter the 6-digit OTP sent to your mobile.');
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
        setError(json?.error || 'Invalid OTP. Please try again.');
        return;
      }
      router.replace(isParent ? '/parent/dashboard' : '/student/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-primary to-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" className="inline-block">
            <Logo light />
          </Link>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isParent ? 'Parent & Guardian Portal' : 'Student Learning Portal'}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-white">
            {isParent ? 'Parent Mobile OTP Login' : 'Student Mobile OTP Login'}
          </h1>
          <p className="mt-1.5 max-w-sm text-sm text-slate-300">
            {isParent
              ? 'Sign in using the guardian mobile number registered against your child’s record.'
              : 'Access is exclusively for enrolled students approved by Second School Classes.'}
          </p>
        </div>

        <Card className="border-white/10 shadow-2xl">
          <CardContent className="p-6 sm:p-7">
            {error && (
              <div role="alert" className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                {error}
              </div>
            )}
            {info && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{info}</span>
              </div>
            )}

            {step === 'phone' ? (
              <form onSubmit={requestOtp} className="space-y-4">
                <div>
                  <Label htmlFor="mobile">Registered Mobile Number</Label>
                  <div className="relative mt-1.5 flex">
                    <span className="inline-flex items-center rounded-l-lg border border-r-0 bg-muted px-3 text-sm font-bold text-muted-foreground">
                      +91
                    </span>
                    <Input
                      id="mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="10-digit mobile number"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="rounded-l-none text-base tracking-wider"
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
                  Send OTP
                </Button>
              </form>
            ) : (
              <form onSubmit={verifyOtp} className="space-y-4">
                <div className="rounded-xl border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
                  Verifying <strong className="text-foreground">{maskedMobile}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setOtp('');
                      setError('');
                      setInfo('');
                    }}
                    className="ml-2 font-bold text-secondary hover:underline"
                  >
                    Change
                  </button>
                </div>
                <div>
                  <Label htmlFor="otp">Enter 6-Digit OTP</Label>
                  <Input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="••••••"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="mt-1.5 text-center text-xl font-extrabold tracking-[0.4em]"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  Verify &amp; Continue
                </Button>
                <div className="text-center">
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={() => requestOtp()}
                    className="text-xs font-bold text-secondary disabled:text-muted-foreground hover:underline"
                  >
                    {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 space-y-2 border-t pt-4 text-center text-xs text-muted-foreground">
              {isParent ? (
                <p>
                  Are you a student?{' '}
                  <Link href="/login" className="font-bold text-primary hover:underline">
                    Student Login
                  </Link>
                </p>
              ) : (
                <>
                  <p>
                    New student?{' '}
                    <Link href="/register" className="font-bold text-primary hover:underline">
                      Submit Admission Application
                    </Link>
                  </p>
                  <p>
                    Parent or Guardian?{' '}
                    <Link href="/parent/login" className="font-bold text-primary hover:underline">
                      Parent Login
                    </Link>
                  </p>
                </>
              )}
              <Link href="/" className="mt-2 inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Homepage
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
