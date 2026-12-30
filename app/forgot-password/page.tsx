import type { Metadata } from 'next';
import { OtpLoginForm } from '@/components/site/otp-login-form';

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: 'Reset your Second School Classes student or parent password via OTP.',
  alternates: { canonical: '/forgot-password' },
};

export default function ForgotPasswordPage() {
  return <OtpLoginForm portal="student" allowPortalSwitch initialMode="reset" />;
}
