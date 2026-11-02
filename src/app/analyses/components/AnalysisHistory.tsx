'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Clock3, FileText } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { listAnalyses } from '@/lib/analysisApi';
import { listArchivedCvs } from '@/lib/cvApi';
import type { Analysis, ApiResponse, CvVersion, JobApplication } from '@/lib/types';

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function AnalysisHistory({
  jobs,
  activeCvs,
  selectedAnalysisId,
}: {
  jobs: JobApplication[];
  activeCvs: CvVersion[];
  selectedAnalysisId: string | null;
}) {
  const historyQuery = useQuery({
    queryKey: ['analyses', 'history'],
    queryFn: async () => responseData(await listAnalyses()).analyses,
    staleTime: 30_000,
  });
  const archivedCvsQuery = useQuery({
    queryKey: ['cvs', 'archived'],
    queryFn: async () => responseData(await listArchivedCvs()).resumes,
  });

  if (historyQuery.isLoading) return <LoadingSpinner label="Loading analysis history..." className="min-h-40" />;
  if (historyQuery.isError) return <div className="space-y-3 rounded-xl bg-slate-50 p-4">
    <ErrorAlert message={getApiErrorMessage(historyQuery.error, 'Analysis history could not be loaded.')} />
    <Button variant="outline" onClick={() => void historyQuery.refetch()}>Try again</Button>
  </div>;

  const cvById = new Map([...activeCvs, ...(archivedCvsQuery.data ?? [])].map((cv) => [cv.id, cv]));
  const jobById = new Map(jobs.map((job) => [job.id, job]));
  const analyses = historyQuery.data ?? [];

  if (!analyses.length) return <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No completed analyses yet. Choose an active CV and a draft job above to get started.</p>;

  return <ol className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white" aria-label="Completed analysis history">
    {analyses.map((analysis: Analysis) => {
      const job = jobById.get(analysis.jobApplicationId);
      const cv = job ? cvById.get(job.cvVersionId) : undefined;
      const selected = analysis.id === selectedAnalysisId;

      return <li key={analysis.id}>
        <Link
          href={`/analyses?analysisId=${encodeURIComponent(analysis.id)}`}
          aria-current={selected ? 'page' : undefined}
          className={`flex min-w-0 flex-col gap-3 p-4 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral sm:flex-row sm:items-center sm:justify-between sm:px-5 ${selected ? 'bg-[#f1f5fa]' : ''}`}
        >
          <span className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf2f8] text-navy"><FileText aria-hidden="true" className="h-4 w-4" /></span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-charcoal">{job?.jobTitle || 'Job details unavailable'}</span>
              <span className="mt-0.5 block truncate text-sm text-slate-600">{job?.company || 'Company unavailable'} · {cv?.title || 'CV details unavailable'}</span>
              <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Clock3 aria-hidden="true" className="h-3.5 w-3.5" /> {formatDate(analysis.createdAt)} · Completed</span>
            </span>
          </span>
          <span className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
            <span className="text-right"><span className="block text-xs text-slate-500">Overall match</span><span className="text-lg font-bold text-navy">{analysis.overallMatchScore}%</span></span>
            <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-navy" />
          </span>
        </Link>
      </li>;
    })}
  </ol>;
}
