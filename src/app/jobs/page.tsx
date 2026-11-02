import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { JobWorkspace } from './components/JobWorkspace';

export default function JobsPage() {
  return <Suspense fallback={<LoadingSpinner className="min-h-[55vh]" />}><JobWorkspace /></Suspense>;
}
