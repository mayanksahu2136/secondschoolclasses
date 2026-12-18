import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/student/auth-forms';

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: 'Reset your Second School Classes student account password.',
  alternates: { canonical: '/forgot-password' },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
