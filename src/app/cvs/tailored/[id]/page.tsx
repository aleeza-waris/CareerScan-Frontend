import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { TailoredCvDetailClient } from '../../components/TailoredCvDetailClient';

type TailoredCvPageProps = { params: Promise<{ id: string }> };

export default function TailoredCvDetailPage({ params }: TailoredCvPageProps) {
  return <Suspense fallback={<LoadingSpinner className="min-h-[55vh]" />}><TailoredCvPageContent params={params} /></Suspense>;
}

async function TailoredCvPageContent({ params }: TailoredCvPageProps) {
  const { id } = await params;
  return <TailoredCvDetailClient id={id} />;
}
