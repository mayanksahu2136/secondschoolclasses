import type { Metadata } from 'next';
import { PaperLibrary } from '@/components/site/paper-library';
import { getPublishedQuestionPapers } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Previous Year Question Papers' };

export default async function StudentPapersPage() {
  const papers = await getPublishedQuestionPapers();

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold">Previous Year Question Papers</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Filter by class, subject, board and year. Preview or download permitted papers.
      </p>
      <PaperLibrary papers={papers} />
    </div>
  );
}
