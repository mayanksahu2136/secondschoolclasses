'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, GraduationCap, KeyRound, Loader2, Smartphone, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/site/logo';

export function OtpLoginForm({
  portal: initialPortal = 'student',
  allowPortalSwitch = false,
}: {
  portal?: 'student' | 'parent';
  allowPortalSwitch?: boolean;
}) {
  const router = useRouter();
  const [portal, setPortal] = useState<'student' | 'parent'>(initialPortal);
  const isParent = portal === 'parent';

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [maskedMobile, setMaskedMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpLength, setOtpLength] = useState(6);
  const [deliveryLabel, setDeliveryLabel] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const switchPortal = (next: 'student' | 'parent') => {
    setPortal(next);
    setStep('phone');
    setOtp('');
    setDeliveryLabel('');
    setError('');
  };

  const cleanPhone = phone.replace(/\D/g, '').slice(-10);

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
      const dStatus = String(json?.delivery?.status || '').toUpperCase();
      setDeliveryLabel(
        dStatus === 'DELIVERED'
          ? 'OTP delivered to'
          : dStatus === 'SENT_TO_MODEM'
            ? 'OTP submitted for'
            : 'OTP queued for'
      );
      setCooldown(Number(json.resendInSeconds || 60));
      setStep('otp');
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

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-primary to-slate-900 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" aria-label="Second School Classes">
            <Logo light />
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold text-white">
            {allowPortalSwitch ? 'Login' : isParent ? 'Parent Login' : 'Student Login'}
          </h1>
        </div>

        <Card className="border-white/10 shadow-2xl">
          <CardContent className="p-6">
            {allowPortalSwitch && (
              <div
                role="tablist"
                aria-label="Choose account type"
                className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={portal === 'student'}
                  onClick={() => switchPortal('student')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${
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
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${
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
              <div role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
                {error}
              </div>
            )}

            {step === 'phone' ? (
              <form onSubmit={requestOtp} className="space-y-4">
                <div>
                  <Label htmlFor="mobile">
                    {isParent ? 'Registered Guardian Mobile' : 'Registered Student Mobile'}
                  </Label>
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
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{deliveryLabel || 'OTP queued for'} <strong className="text-foreground">{maskedMobile}</strong></span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setOtp('');
                      setDeliveryLabel('');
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
                  Verify OTP
                </Button>
                <div className="text-center">
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={() => requestOtp()}
                    className="text-xs font-semibold text-secondary disabled:text-muted-foreground hover:underline"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs">
              <Link href="/" className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" /> Home
              </Link>
              {!allowPortalSwitch && (
                <Link
                  href={isParent ? '/login' : '/parent/login'}
                  className="font-semibold text-primary hover:underline"
                >
                  {isParent ? 'Student Login' : 'Parent Login'}
                </Link>
              )}
              {allowPortalSwitch && (
                <Link href="/register" className="font-semibold text-primary hover:underline">
                  Admission Form
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
