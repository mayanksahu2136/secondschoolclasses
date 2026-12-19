'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { PublicShell, SectionHeading } from '@/components/site/public-shell';
import { OtpLoginForm } from '@/components/site/otp-login-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowRight, Sparkles, Users, GraduationCap, Shield } from 'lucide-react';

export default function LoginContent() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden bg-primary py-14 lg:py-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
        </div>
        <div className="container-wide relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            <SectionHeading
              as="h1"
              light
              align="center"
              eyebrow="Student Portal"
              title="Welcome back"
              subtitle="Sign in with your registered mobile number to access your dashboard, tests, and study materials."
            />
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white/10 p-4 text-center">
                <Sparkles className="mx-auto h-6 w-6 text-gold" />
                <p className="mt-2 text-sm font-bold text-white">OTP Login</p>
                <p className="text-xs text-white/70">Secure, passwordless</p>
              </div>
              <div className="rounded-xl bg-white/10 p-4 text-center">
                <Shield className="mx-auto h-6 w-6 text-gold" />
                <p className="mt-2 text-sm font-bold text-white">Instant Access</p>
                <p className="text-xs text-white/70">No passwords to remember</p>
              </div>
              <div className="rounded-xl bg-white/10 p-4 text-center">
                <GraduationCap className="mx-auto h-6 w-6 text-gold" />
                <p className="mt-2 text-sm font-bold text-white">All Devices</p>
                <p className="text-xs text-white/70">Works everywhere</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-wide max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card>
              <CardContent className="p-6 sm:p-8">
                <OtpLoginForm portal="student" />
                <div className="mt-6 space-y-3 text-center">
                  <p className="text-sm text-muted-foreground">
                    Don&apos;t have an account?{' '}
                    <Link href="/register" className="font-bold text-primary hover:underline">
                      Apply for admission
                    </Link>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Parent or guardian?{' '}
                    <Link href="/parent/login" className="font-bold text-primary hover:underline">
                      Parent Login
                    </Link>
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="mt-8 grid gap-4 text-center">
              <Link href="/classes">
                <Button variant="outline" className="w-full gap-2">
                  <Sparkles className="h-4 w-4" />
                  Explore Courses
                </Button>
              </Link>
              <Link href="/test-series">
                <Button variant="outline" className="w-full gap-2">
                  <GraduationCap className="h-4 w-4" />
                  View Test Series
                </Button>
              </Link>
              <Link href="/contact?enquiry=true">
                <Button variant="outline" className="w-full gap-2">
                  <Users className="h-4 w-4" />
                  Enquire Now
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </PublicShell>
  );
}