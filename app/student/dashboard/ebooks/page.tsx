import type { Metadata } from 'next';
import { EbookLibrary } from '@/components/site/resource-libraries';
import { getPublishedEbooks } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My Ebooks' };

export default async function StudentEbooksPage() {
  const ebooks = await getPublishedEbooks();

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold">My Ebooks</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Digital books available to you as a student.
      </p>
      <EbookLibrary ebooks={ebooks} />
    </div>
  );
}
