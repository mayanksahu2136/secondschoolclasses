import type { Metadata } from 'next';
import { OtpLoginForm } from '@/components/site/otp-login-form';

export const metadata: Metadata = {
  title: 'Parent Login — Second School Classes',
  description: 'Sign in to the Parent Progress Dashboard using your registered guardian mobile number and OTP.',
  alternates: { canonical: '/parent/login' },
};

export default function ParentLoginPage() {
  return <OtpLoginForm portal="parent" allowPortalSwitch />;
}
