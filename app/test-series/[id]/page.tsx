import { Suspense } from 'react';
import type { Metadata } from 'next';
import { PublicShell } from '@/components/site/public-shell';
import { TestWorkspace } from '@/components/site/test-workspace';

export const metadata: Metadata = {
  title: 'Online Test',
  description: 'Take an online practice test with a live timer and instant server-evaluated results.',
};

export default function TestPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="container-wide py-24 text-center text-muted-foreground">Loading test…</div>}>
        <TestWorkspace />
      </Suspense>
    </PublicShell>
  );
}
