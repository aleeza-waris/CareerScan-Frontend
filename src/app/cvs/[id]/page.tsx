import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { CvDetailClient } from '../components/CvDetailClient';

type CvPageProps = { params: Promise<{ id: string }> };

export default function CvDetailPage({ params }: CvPageProps) {
  return <Suspense fallback={<LoadingSpinner className="min-h-[55vh]" />}><CvPageContent params={params} /></Suspense>;
}

async function CvPageContent({ params }: CvPageProps) {
  const { id } = await params;
  return <CvDetailClient id={id} />;
}
