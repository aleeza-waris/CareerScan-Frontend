'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, CalendarDays, FileText, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { listAnalyses } from '@/lib/analysisApi';
import { getCv } from '@/lib/cvApi';
import { getJob } from '@/lib/jobApi';
import type { Analysis, ApiResponse, CvVersion, JobApplication } from '@/lib/types';

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

export function JobDetailClient({ id }: { id: string }) {
  const jobQuery = useQuery({
    queryKey: ['jobs', id],
    queryFn: async () => responseData(await getJob(id)).job,
    enabled: Boolean(id),
  });
  const analysisQuery = useQuery({
    queryKey: ['analyses', 'history'],
    queryFn: async () => responseData(await listAnalyses()).analyses,
    enabled: jobQuery.data?.status === 'analyzed',
    staleTime: 30_000,
  });
  const cvQuery = useQuery({
    queryKey: ['cvs', 'detail', jobQuery.data?.cvVersionId],
    queryFn: async () => responseData(await getCv(jobQuery.data!.cvVersionId)).resume,
    enabled: Boolean(jobQuery.data?.cvVersionId),
  });

  if (jobQuery.isLoading) return <LoadingSpinner label="Loading job details..." className="min-h-[55vh]" />;
  if (jobQuery.isError || !jobQuery.data) return <section className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-semibold text-charcoal">Job details could not load</h1><ErrorAlert message={getApiErrorMessage(jobQuery.error, 'Check your connection and try again.')} /><Button variant="outline" onClick={() => void jobQuery.refetch()}>Try again</Button></section>;
  const relatedAnalyses = analysisQuery.data?.filter((analysis) => analysis.jobApplicationId === id) ?? [];
  return (
    <JobDetail
      job={jobQuery.data}
      cv={cvQuery.data}
      cvLoading={cvQuery.isLoading}
      cvError={cvQuery.isError ? getApiErrorMessage(cvQuery.error, 'The CV for this job could not load.') : null}
      onRetryCv={() => void cvQuery.refetch()}
      analyses={relatedAnalyses}
      analysisLoading={analysisQuery.isLoading}
      analysisError={analysisQuery.isError ? getApiErrorMessage(analysisQuery.error, 'Analysis details could not load.') : null}
    />
  );
}

function JobDetail({ job, cv, cvLoading, cvError, onRetryCv, analyses, analysisLoading, analysisError }: { job: JobApplication; cv?: CvVersion; cvLoading: boolean; cvError: string | null; onRetryCv: () => void; analyses: Analysis[]; analysisLoading: boolean; analysisError: string | null }) {
  const latestAnalysis = [...analyses].sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime())[0];
  const status = job.isAnalyzing ? 'Analysis in progress' : job.status === 'analyzed' ? 'Analyzed' : 'Draft';
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/jobs" className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"><ArrowLeft className="h-4 w-4" /> Back to jobs</Link>
      <header className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Job target</p><h1 className="mt-2 break-words text-2xl font-bold text-charcoal sm:text-3xl">{job.jobTitle}</h1><p className="mt-1 text-base text-slate-600">{job.company || 'Company not provided'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${job.status === 'analyzed' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{status}</span></div>
        <div className="mt-5 flex flex-wrap gap-2"><Link href={`/cvs/${job.cvVersionId}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-navy hover:bg-slate-50"><FileText className="h-4 w-4" /> View associated CV</Link>{job.status === 'analyzed' && <a href="#related-analysis" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-navy hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">View related analysis</a>}<span className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-slate-50 px-4 text-sm text-slate-600"><CalendarDays className="h-4 w-4" /> Added {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(job.createdAt))}</span></div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7" aria-labelledby="job-cv-heading">
        <h2 id="job-cv-heading" className="text-lg font-semibold text-charcoal">CV used for this job</h2>
        {cvLoading ? <LoadingSpinner label="Loading CV details..." className="min-h-20" /> : cvError ? (
          <div className="mt-3 space-y-3"><ErrorAlert message={cvError} /><Button type="button" variant="outline" onClick={onRetryCv}>Try again</Button></div>
        ) : cv ? (
          <Link href={`/cvs/${cv.id}`} className="mt-3 flex min-w-0 flex-col rounded-xl bg-slate-50 p-4 text-sm hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
            <span className="break-words font-semibold text-navy">{cv.title}</span>
            <span className="mt-1 break-all text-slate-600">{cv.filename}</span>
          </Link>
        ) : (
          <p className="mt-2 text-sm text-slate-600">The CV linked to this job is no longer available.</p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><h2 className="flex items-center gap-2 text-lg font-semibold text-charcoal"><BriefcaseBusiness className="h-5 w-5 text-navy" /> Job description</h2><div className="mt-4 max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">{job.jobDescription || 'No job description has been added.'}</div></section>

      <section id="related-analysis" className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold text-charcoal">Related analysis</h2>{job.isAnalyzing ? <p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><LoaderCircle className="h-4 w-4 animate-spin text-navy" /> An analysis is running for this job.</p> : job.status !== 'analyzed' ? <p className="mt-2 text-sm leading-6 text-slate-600">No completed analysis is associated with this job yet.</p> : analysisLoading ? <LoadingSpinner className="min-h-24" /> : analysisError ? <div className="mt-3" role="alert"><ErrorAlert message={analysisError} /></div> : latestAnalysis ? <AnalysisSummary analysis={latestAnalysis} /> : <p className="mt-2 text-sm leading-6 text-slate-600">We couldn&apos;t find the completed analysis for this job. Refresh the page and try again.</p>}</section>

      <p className="text-xs leading-5 text-slate-500">Job details are read-only here. To remove a job, return to My Jobs and choose Remove.</p>
    </div>
  );
}

function AnalysisSummary({ analysis }: { analysis: Analysis }) {
  return (
    <div className="mt-4 rounded-xl bg-[#f7f8fb] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Overall match</p><p className="mt-1 text-3xl font-bold text-navy">{analysis.overallMatchScore}%</p></div><p className="text-xs text-slate-500">{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(analysis.createdAt))}</p></div>
      <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-700">{analysis.executiveSummary}</p>
      {analysis.matchingKeywords.length > 0 && <div className="mt-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Matching keywords</h3><ul className="mt-2 flex flex-wrap gap-2">{analysis.matchingKeywords.map((keyword, index) => <li key={`${keyword}-${index}`} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">{keyword}</li>)}</ul></div>}
      {analysis.missingKeywords.length > 0 && <div className="mt-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Missing keywords</h3><ul className="mt-2 flex flex-wrap gap-2">{analysis.missingKeywords.map((keyword, index) => <li key={`${keyword}-${index}`} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">{keyword}</li>)}</ul></div>}
      <Link href={`/analyses?analysisId=${encodeURIComponent(analysis.id)}`} className="mt-4 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-navy hover:bg-white">Open full analysis <ArrowUpRight className="h-4 w-4" /></Link>
    </div>
  );
}
