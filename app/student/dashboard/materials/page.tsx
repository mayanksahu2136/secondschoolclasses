import type { Metadata } from 'next';
import { MaterialLibrary } from '@/components/site/resource-libraries';
import { getPublishedStudyMaterials } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My Study Material' };

export default async function StudentMaterialsPage() {
  const materials = await getPublishedStudyMaterials();

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold">My Study Material</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Resources for your classes. Preview and download any material.
      </p>
      <MaterialLibrary materials={materials} />
    </div>
  );
}
