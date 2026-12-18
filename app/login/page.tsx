import type { Metadata } from 'next';
import { LoginForm } from '@/components/student/auth-forms';

export const metadata: Metadata = {
  title: 'Student Login',
  description: 'Sign in to the Second School Classes student portal.',
};

export default function LoginPage() {
  return <LoginForm />;
}
