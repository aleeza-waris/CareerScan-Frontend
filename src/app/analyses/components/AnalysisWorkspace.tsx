'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, BriefcaseBusiness, FileText, History, RotateCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { createAnalysis, getAnalysis } from '@/lib/analysisApi';
import { getCv, listCvs } from '@/lib/cvApi';
import { getJob, listJobs } from '@/lib/jobApi';
import type { ApiResponse, CvVersion, JobApplication } from '@/lib/types';
import { AnalysisHistory } from './AnalysisHistory';
import { AnalysisResults } from './AnalysisResults';

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

export function AnalysisWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const analysisId = searchParams.get('analysisId');
  const [selectedCvId, setSelectedCvId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [cvPickerOpen, setCvPickerOpen] = useState(false);
  const [jobPickerOpen, setJobPickerOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const cvsQuery = useQuery({
    queryKey: ['cvs', 'active'],
    queryFn: async () => responseData(await listCvs()).resumes.filter((cv) => !cv.isTailored && !cv.isArchived),
  });
  const jobsQuery = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => responseData(await listJobs()).jobs,
  });
  const analysisQuery = useQuery({
    queryKey: ['analyses', 'detail', analysisId],
    queryFn: async () => responseData(await getAnalysis(analysisId!)).analysis,
    enabled: Boolean(analysisId),
  });
  const relatedJobQuery = useQuery({
    queryKey: ['jobs', analysisQuery.data?.jobApplicationId],
    queryFn: async () => responseData(await getJob(analysisQuery.data!.jobApplicationId)).job,
    enabled: Boolean(analysisQuery.data?.jobApplicationId),
  });
  const relatedCvQuery = useQuery({
    queryKey: ['cvs', 'detail', relatedJobQuery.data?.cvVersionId],
    queryFn: async () => responseData(await getCv(relatedJobQuery.data!.cvVersionId)).resume,
    enabled: Boolean(relatedJobQuery.data?.cvVersionId),
  });

  const analysisMutation = useMutation({
    mutationFn: async (jobApplicationId: string) => responseData(await createAnalysis({ jobApplicationId })).analysis,
    onSuccess: async (analysis) => {
      queryClient.setQueryData(['analyses', 'detail', analysis.id], analysis);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['analyses', 'history'] }),
        queryClient.invalidateQueries({ queryKey: ['jobs'] }),
      ]);
      router.push(`/analyses?analysisId=${encodeURIComponent(analysis.id)}`);
    },
    onError: async () => {
      await queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });

  const cvs = cvsQuery.data ?? [];
  const jobs = jobsQuery.data ?? [];
  const selectedCv = cvs.find((cv) => cv.id === selectedCvId);
  const selectedJob = jobs.find((job) => job.id === selectedJobId && job.cvVersionId === selectedCvId);
  const jobsForCv = selectedCvId ? jobs.filter((job) => job.cvVersionId === selectedCvId) : [];
  const currentJob = selectedJob;
  const canSubmit = Boolean(
    selectedCv && currentJob && currentJob.status === 'draft' && !currentJob.isAnalyzing &&
    !cvsQuery.isLoading && !cvsQuery.isError && !jobsQuery.isLoading && !jobsQuery.isError
  );

  function handleCvChange(cvVersionId: string) {
    setSelectedCvId(cvVersionId);
    setSelectedJobId('');
    setCvPickerOpen(false);
    setJobPickerOpen(false);
    analysisMutation.reset();
  }

  function handleJobChange(jobApplicationId: string) {
    setSelectedJobId(jobApplicationId);
    setJobPickerOpen(false);
    analysisMutation.reset();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">CareerScan analysis</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">Resume Match</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Compare your resume with a job description and discover opportunities to improve your ATS match.</p>
        </div>
        <Button type="button" variant="outline" aria-expanded={historyOpen} aria-controls={historyOpen ? 'analysis-history' : undefined} onClick={() => setHistoryOpen((open) => !open)}>
          <History aria-hidden="true" className="h-4 w-4" /> {historyOpen ? 'Hide history' : 'Previous analyses'}
        </Button>
      </header>

      <p className="text-sm font-medium text-navy">Select a CV <span className="px-1 text-slate-400">→</span> Select a Job Description <span className="px-1 text-slate-400">→</span> Scan for Match <span className="px-1 text-slate-400">→</span> Review Results</p>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <section className="flex min-h-[300px] min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="resume-selection-heading">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf2f8] text-navy"><FileText aria-hidden="true" className="h-5 w-5" /></span>
            <div className="min-w-0"><h2 id="resume-selection-heading" className="text-lg font-semibold text-charcoal">Your Resume</h2><p className="mt-1 text-sm leading-5 text-slate-600">Choose an active resume to compare with a saved job description.</p></div>
          </div>

          <div className="mt-5 flex-1">
            {cvsQuery.isLoading && <LoadingSpinner className="min-h-24" />}
            {cvsQuery.isError && <div className="space-y-3"><ErrorAlert message={getApiErrorMessage(cvsQuery.error, 'Active resumes could not be loaded.')} /><Button type="button" variant="outline" onClick={() => void cvsQuery.refetch()}>Reload resumes</Button></div>}
            {!cvsQuery.isLoading && !cvsQuery.isError && !cvs.length && <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">No active resumes yet. Add one in My CVs to start a match.</p>}

            {!cvsQuery.isLoading && !cvsQuery.isError && cvs.length > 0 && selectedCv && <div className="rounded-xl border border-[#dce7f5] bg-[#f7f8fb] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected resume</p>
              <h3 className="mt-1 break-words font-semibold text-charcoal">{selectedCv.title}</h3>
              <p className="mt-1 break-all text-sm text-slate-600">{selectedCv.filename}</p>
              <p className="mt-2 text-xs uppercase text-slate-500">{selectedCv.format}{selectedCv.fileSize !== undefined ? ` | ${Math.round(selectedCv.fileSize / 1024)} KB` : ''}</p>
              <Button type="button" variant="outline" disabled={analysisMutation.isPending} aria-expanded={cvPickerOpen} aria-controls={cvPickerOpen ? 'analysis-cv-picker' : undefined} onClick={() => setCvPickerOpen((open) => !open)} className="mt-4">{cvPickerOpen ? 'Close selection' : 'Change CV'}</Button>
            </div>}

            {!cvsQuery.isLoading && !cvsQuery.isError && cvs.length > 0 && !selectedCv && <div className="flex min-h-28 flex-col items-start justify-center gap-3">
              <p className="text-sm text-slate-600">No resume selected.</p>
              <Button type="button" disabled={analysisMutation.isPending} aria-expanded={cvPickerOpen} aria-controls={cvPickerOpen ? 'analysis-cv-picker' : undefined} onClick={() => setCvPickerOpen(true)}><FileText aria-hidden="true" className="h-4 w-4" /> Select a CV</Button>
            </div>}

            {cvPickerOpen && !cvsQuery.isError && cvs.length > 0 && <div id="analysis-cv-picker" className="mt-4 space-y-3 rounded-xl border border-slate-200 p-4">
              <label htmlFor="analysis-cv-select" className="block text-sm font-medium text-charcoal">Choose an active resume</label>
              <select id="analysis-cv-select" value={selectedCvId} onChange={(event) => handleCvChange(event.target.value)} disabled={analysisMutation.isPending} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20">
                <option value="">Select a CV</option>
                {cvs.map((cv: CvVersion) => <option key={cv.id} value={cv.id}>{cv.title} | {cv.filename}</option>)}
              </select>
              <button type="button" onClick={() => setCvPickerOpen(false)} className="text-sm font-medium text-slate-600 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">Cancel</button>
            </div>}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4"><Link href="/cvs" className="inline-flex min-h-8 items-center text-sm font-medium text-navy underline underline-offset-2">Manage resumes in My CVs</Link></div>
        </section>

        <section className="flex min-h-[300px] min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="job-selection-heading">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff0e9] text-coral"><BriefcaseBusiness aria-hidden="true" className="h-5 w-5" /></span>
            <div className="min-w-0"><h2 id="job-selection-heading" className="text-lg font-semibold text-charcoal">Job Description</h2><p className="mt-1 text-sm leading-5 text-slate-600">Choose a saved job linked to the resume you selected.</p></div>
          </div>

          <div className="mt-5 flex-1">
            {!selectedCv && <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">Select a resume first. Saved jobs are linked to the resume they were created with.</p>}
            {selectedCv && jobsQuery.isLoading && <LoadingSpinner className="min-h-24" />}
            {selectedCv && jobsQuery.isError && <div className="space-y-3"><ErrorAlert message={getApiErrorMessage(jobsQuery.error, 'Saved jobs could not be loaded.')} /><Button type="button" variant="outline" onClick={() => void jobsQuery.refetch()}>Reload jobs</Button></div>}
            {selectedCv && !jobsQuery.isLoading && !jobsQuery.isError && !jobs.length && <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">No saved jobs yet. Add a job description in Jobs to continue.</p>}
            {selectedCv && !jobsQuery.isLoading && !jobsQuery.isError && jobs.length > 0 && !jobsForCv.length && <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">No saved jobs are linked to <span className="font-semibold text-charcoal">{selectedCv.title}</span>. Add a job using this resume.</p>}

            {selectedJob && <div className="rounded-xl border border-[#f0e0d3] bg-[#fffaf6] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected job</p>
              <h3 className="mt-1 break-words font-semibold text-charcoal">{selectedJob.jobTitle}</h3>
              <p className="mt-1 break-words text-sm text-slate-600">{selectedJob.company}</p>
              <p className="mt-2 text-xs font-medium text-slate-500">{selectedJob.isAnalyzing ? 'Analysis in progress' : selectedJob.status === 'analyzed' ? 'Already analyzed' : 'Ready to scan'}</p>
              {selectedJob.jobDescription && <p className="mt-2 line-clamp-3 whitespace-pre-line break-words text-xs leading-5 text-slate-600">{selectedJob.jobDescription}</p>}
              <Button type="button" variant="outline" disabled={analysisMutation.isPending} aria-expanded={jobPickerOpen} aria-controls={jobPickerOpen ? 'analysis-job-picker' : undefined} onClick={() => setJobPickerOpen((open) => !open)} className="mt-4">{jobPickerOpen ? 'Close selection' : 'Change Job'}</Button>
            </div>}

            {selectedCv && !selectedJob && !jobsQuery.isLoading && !jobsQuery.isError && jobsForCv.length > 0 && <div className="flex min-h-28 flex-col items-start justify-center gap-3">
              <p className="text-sm text-slate-600">No job selected for this resume.</p>
              <Button type="button" variant="outline" disabled={analysisMutation.isPending} aria-expanded={jobPickerOpen} aria-controls={jobPickerOpen ? 'analysis-job-picker' : undefined} onClick={() => setJobPickerOpen(true)}><BriefcaseBusiness aria-hidden="true" className="h-4 w-4" /> Select a Job</Button>
            </div>}

            {jobPickerOpen && selectedCv && !jobsQuery.isError && jobsForCv.length > 0 && <div id="analysis-job-picker" className="mt-4 space-y-3 rounded-xl border border-slate-200 p-4">
              <label htmlFor="analysis-job-select" className="block text-sm font-medium text-charcoal">Choose a saved job description</label>
              <select id="analysis-job-select" value={selectedJobId} onChange={(event) => handleJobChange(event.target.value)} disabled={analysisMutation.isPending} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20">
                <option value="">Select a job</option>
                {jobsForCv.map((job: JobApplication) => <option key={job.id} value={job.id}>{job.jobTitle} | {job.company}{job.isAnalyzing ? ' | Analysis in progress' : job.status === 'analyzed' ? ' | Already analyzed' : ''}</option>)}
              </select>
              <button type="button" onClick={() => setJobPickerOpen(false)} className="text-sm font-medium text-slate-600 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">Cancel</button>
            </div>}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4"><Link href="/jobs" className="inline-flex min-h-8 items-center text-sm font-medium text-navy underline underline-offset-2">Manage job descriptions in Jobs</Link></div>
        </section>
      </div>

      {selectedJob?.isAnalyzing && <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950"><p className="font-semibold">Analysis in progress</p><p className="mt-1 leading-6">This can take a little while. Refresh the job status to see whether it has finished. If the attempt appears stuck, the server can safely check whether a retry is allowed.</p><div className="mt-3 flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => void jobsQuery.refetch()}><RotateCw aria-hidden="true" className="h-4 w-4" /> Refresh job status</Button><Button type="button" variant="outline" disabled={analysisMutation.isPending} isLoading={analysisMutation.isPending} loadingText="Checking..." onClick={() => analysisMutation.mutate(selectedJob.id)}>Retry if stuck</Button></div></div>}
      {selectedJob?.status === 'analyzed' && <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">This job has already been analyzed. Open the analysis history above to review its completed report.</p>}
      {analysisMutation.isError && <div className="space-y-2"><ErrorAlert message={getApiErrorMessage(analysisMutation.error, 'The analysis could not be started. Check your connection and retry if this job is still eligible.')} /><p className="text-xs leading-5 text-slate-500">The job status has been refreshed. If it is still a draft and no analysis is running, you can try again.</p></div>}
      <div className="flex flex-col items-center gap-3 py-2">
        <Button type="button" disabled={!canSubmit || analysisMutation.isPending} isLoading={analysisMutation.isPending} loadingText="Scanning for match..." onClick={() => currentJob && analysisMutation.mutate(currentJob.id)} className="w-full min-h-12 text-base sm:w-auto sm:min-w-64">
          <Activity aria-hidden="true" className="h-4 w-4" /> Scan for Match
        </Button>
        {!selectedCv || !selectedJob
          ? <p className="text-center text-xs text-slate-500">Select a resume and a saved job description to scan for a match.</p>
          : selectedJob.isAnalyzing
            ? <p className="text-center text-xs text-slate-500">Wait for this job&apos;s analysis to finish before starting another scan.</p>
            : selectedJob.status === 'analyzed'
              ? <button type="button" onClick={() => setHistoryOpen(true)} className="text-xs font-medium text-navy underline underline-offset-2">View previous analysis</button>
              : null}
      </div>

      {analysisId && analysisQuery.isLoading && <LoadingSpinner className="min-h-52" />}
      {analysisId && analysisQuery.isError && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold text-charcoal">Analysis unavailable</h2><ErrorAlert message={getApiErrorMessage(analysisQuery.error, 'This report could not be loaded. It may have been removed or is no longer available.')} /><div className="flex flex-wrap gap-3"><Button type="button" variant="outline" onClick={() => void analysisQuery.refetch()}>Try again</Button><Link href="/analyses" className="inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-semibold text-navy hover:bg-slate-50">Back to analysis setup</Link></div></section>}
      {analysisQuery.data && <AnalysisResults analysis={analysisQuery.data} job={relatedJobQuery.data} cv={relatedCvQuery.data} />}

      {historyOpen && <section id="analysis-history" className="space-y-4 scroll-mt-24" aria-labelledby="analysis-history-heading">
        <div><h2 id="analysis-history-heading" className="text-xl font-bold text-charcoal">Analysis history</h2><p className="mt-1 text-sm text-slate-600">Completed reports for your saved job targets.</p></div>
        <AnalysisHistory jobs={jobs} activeCvs={cvs} selectedAnalysisId={analysisId} />
      </section>}
    </div>
  );
}
