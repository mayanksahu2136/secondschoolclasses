import type { Metadata } from 'next';
import { RegisterForm } from '@/components/student/auth-forms';

export const metadata: Metadata = {
  title: 'Create Student Account',
  description: 'Register for a Second School Classes student account.',
  alternates: { canonical: '/register' },
};

export default function RegisterPage() {
  return <RegisterForm />;
}
