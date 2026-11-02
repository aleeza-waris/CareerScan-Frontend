import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { AnalysisWorkspace } from './components/AnalysisWorkspace';

export default function AnalysesPage() {
  return (
    <Suspense fallback={<LoadingSpinner className="min-h-[55vh]" />}>
      <AnalysisWorkspace />
    </Suspense>
  );
}
