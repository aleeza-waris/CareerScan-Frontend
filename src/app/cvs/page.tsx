import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { CvWorkspace } from './components/CvWorkspace';

export default function CvsPage() {
  return <Suspense fallback={<LoadingSpinner className="min-h-[55vh]" />}><CvWorkspace /></Suspense>;
}
