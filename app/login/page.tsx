import type { Metadata } from 'next';
import LoginContent from './login-content';

export const metadata: Metadata = {
  title: 'Student Login — Second School Classes',
  description: 'Sign in to the Second School Classes Student Portal using your registered mobile number and OTP.',
  alternates: { canonical: '/login' },
};

export default function StudentLoginPage() {
  return <LoginContent />;
}