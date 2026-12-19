'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, LogIn, UserPlus, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/site/logo';

const TOKEN_KEY = 'ssc_student_token';

export function getStudentToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setStudentToken(token: string) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearStudentToken() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(TOKEN_KEY);
}

export async function apiAuth(action: string, body: Record<string, unknown>) {
  const token = getStudentToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch('/api/auth', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({ action, ...body }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || 'Request failed');
  return json;
}

export async function apiAuthGet(token?: string | null, optional = false) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(optional ? '/api/auth?check=1' : '/api/auth', {
    method: 'GET',
    headers,
    credentials: 'same-origin',
  });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.student || null;
}

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type LoginValues = z.infer<typeof loginSchema>;

const registerSchema = loginSchema
  .extend({
    fullName: z.string().min(2, 'Full name is required'),
    phone: z.string().trim().optional(),
    classLabel: z.string().trim().optional(),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
type RegisterValues = z.infer<typeof registerSchema>;

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});
type ForgotValues = z.infer<typeof forgotSchema>;

function AuthCard({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/">
            <Logo />
          </Link>
        </div>
        <Card className="shadow-card">
          <CardContent className="pt-6">
            <h1 className="text-center text-2xl font-extrabold">{title}</h1>
            <p className="mt-1 text-center text-[13.5px] text-muted-foreground">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          <Link href="/" className="font-semibold hover:text-primary">
            Back to website
          </Link>
        </p>
      </div>
    </main>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    apiAuthGet(getStudentToken(), true)
      .then((student) => {
        if (student) router.replace('/student/dashboard');
      })
      .catch(() => {});
  }, [router]);

  const onSubmit = async (values: LoginValues) => {
    setServerError('');
    try {
      const json = await apiAuth('login', { email: values.email, password: values.password });
      if (json.token) setStudentToken(json.token);
      router.replace('/student/dashboard');
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Incorrect email or password.');
    }
  };

  return (
    <AuthCard title="Student Login" subtitle="Sign in to access your classes, tests and materials.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="student@secondschoolclasses.com" {...register('email')} />
          {errors.email && <p className="text-xs font-medium text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" placeholder="Your password" {...register('password')} />
          {errors.password && <p className="text-xs font-medium text-destructive">{errors.password.message}</p>}
        </div>
        {serverError && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
            {serverError}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Sign In
        </Button>
        <div className="flex justify-between text-[13px]">
          <Link href="/forgot-password" className="font-semibold text-secondary hover:underline">
            Forgot password?
          </Link>
          <Link href="/register" className="font-semibold text-secondary hover:underline">
            Create account
          </Link>
        </div>
      </form>
    </AuthCard>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterValues) => {
    setServerError('');
    try {
      await apiAuth('register', {
        email: values.email,
        password: values.password,
        fullName: values.fullName,
        phone: values.phone || '',
        classLabel: values.classLabel || '',
      });
      const json = await apiAuth('login', { email: values.email, password: values.password });
      if (json.token) setStudentToken(json.token);
      router.replace('/student/dashboard');
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof Error && err.message.includes('already exists')
          ? 'An account with this email already exists. Try signing in.'
          : err instanceof Error
            ? err.message
            : 'Registration failed.'
      );
    }
  };

  return (
    <AuthCard title="Create Student Account" subtitle="Register to track tests, materials and announcements.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full Name</Label>
          <Input id="fullName" placeholder="Your full name" {...register('fullName')} />
          {errors.fullName && <p className="text-xs font-medium text-destructive">{errors.fullName.message}</p>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-phone">Phone (optional)</Label>
            <Input id="reg-phone" type="tel" placeholder="10-digit mobile" {...register('phone')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-class">Class (optional)</Label>
            <Input id="reg-class" placeholder="e.g. Class 10" {...register('classLabel')} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-email">Email</Label>
          <Input id="reg-email" type="email" placeholder="student@secondschoolclasses.com" {...register('email')} />
          {errors.email && <p className="text-xs font-medium text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-password">Password</Label>
          <Input id="reg-password" type="password" placeholder="At least 6 characters" {...register('password')} />
          {errors.password && <p className="text-xs font-medium text-destructive">{errors.password.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm Password</Label>
          <Input id="confirmPassword" type="password" placeholder="Repeat password" {...register('confirmPassword')} />
          {errors.confirmPassword && (
            <p className="text-xs font-medium text-destructive">{errors.confirmPassword.message}</p>
          )}
        </div>
        {serverError && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
            {serverError}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Create Account
        </Button>
        <p className="text-center text-[13px]">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-secondary hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (values: ForgotValues) => {
    setServerError('');
    try {
      await apiAuth('reset-password', { email: values.email });
      setSent(true);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Reset failed.');
    }
  };

  return (
    <AuthCard title="Reset Password" subtitle="Submit your email to request a password reset.">
      {sent ? (
        <div className="rounded-xl border border-success/30 bg-success/5 px-4 py-6 text-center">
          <KeyRound className="mx-auto h-8 w-8 text-success" />
          <p className="mt-3 text-sm font-semibold">Reset request recorded</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Your password reset request has been logged. Please contact the academy office if you need immediate assistance.
          </p>
          <Link href="/login" className="mt-4 inline-block text-[13px] font-semibold text-secondary hover:underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="fp-email">Email</Label>
            <Input id="fp-email" type="email" placeholder="student@secondschoolclasses.com" {...register('email')} />
            {errors.email && <p className="text-xs font-medium text-destructive">{errors.email.message}</p>}
          </div>
          {serverError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
              {serverError}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Request Reset
          </Button>
          <p className="text-center text-[13px]">
            <Link href="/login" className="font-semibold text-secondary hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}
