import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { JobDetailClient } from '../components/JobDetailClient';

type JobPageProps = { params: Promise<{ id: string }> };

export default function JobDetailPage({ params }: JobPageProps) {
  return <Suspense fallback={<LoadingSpinner className="min-h-[55vh]" />}><JobPageContent params={params} /></Suspense>;
}

async function JobPageContent({ params }: JobPageProps) {
  const { id } = await params;
  return <JobDetailClient id={id} />;
}
