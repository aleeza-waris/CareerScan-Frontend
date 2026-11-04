'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, FileText, Plus, Trash2 } from 'lucide-react';
import { AppDialog } from '@/components/common/AppDialog';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { listCvs } from '@/lib/cvApi';
import { createJob, deleteJob, listJobs } from '@/lib/jobApi';
import type { ApiResponse, CvVersion, JobApplication } from '@/lib/types';
import type { JobFormValues } from '@/lib/validations/job.schema';
import { JobCreateModal } from './JobCreateModal';

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function formattedDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export function JobWorkspace() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const jobsQuery = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => responseData(await listJobs()).jobs,
  });
  const cvsQuery = useQuery({
    queryKey: ['cvs', 'active'],
    queryFn: async () => responseData(await listCvs()).resumes,
  });
  const createMutation = useMutation({
    mutationFn: async (values: JobFormValues) => responseData(await createJob(values)),
    onSuccess: async (createdJob) => {
      setCreateOpen(false);
      setSuccessMessage(`“${createdJob.jobTitle}” was added to your saved jobs.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['jobs'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });
  const deleteMutation = useMutation({
    mutationFn: async (jobId: string) => {
      const response = await deleteJob(jobId);
      if (!response.data.success) throw new Error(response.data.error);
      return jobId;
    },
    onSuccess: async (jobId) => {
      setDeleteTarget(null);
      setDeleteError(null);
      setSuccessMessage('The job was removed from your saved jobs.');
      queryClient.removeQueries({ queryKey: ['jobs', jobId] });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['jobs'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['cover-letters'] }),
      ]);
    },
    onError: async (error) => {
      setDeleteError(getApiErrorMessage(error, 'We could not remove this job. Please try again.'));
      await queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });

  const cvById = new Map((cvsQuery.data ?? []).map((cv) => [cv.id, cv]));
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Your career workspace</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">Job applications</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Save target roles with the CV you plan to use, then review each job and its available analysis.</p></div>
        <Button type="button" onClick={() => { setSuccessMessage(null); setCreateOpen(true); }}><Plus className="h-4 w-4" /> Add a job</Button>
      </header>

      {successMessage && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">{successMessage}</p>}
      {cvsQuery.isError && <ErrorAlert message="Your saved CVs could not load, so the CV shown for each job may be unavailable." />}
      {jobsQuery.isLoading ? <LoadingSpinner className="min-h-64" /> : jobsQuery.isError ? (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"><ErrorAlert message={getApiErrorMessage(jobsQuery.error, 'Your job applications could not be loaded.')} /><Button variant="outline" onClick={() => void jobsQuery.refetch()}>Try again</Button></section>
      ) : jobsQuery.data?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {jobsQuery.data.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              cv={cvById.get(job.cvVersionId)}
              onDelete={() => {
                setDeleteError(null);
                setDeleteTarget(job);
              }}
              deleteDisabled={deleteMutation.isPending}
            />
          ))}
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white px-5"><EmptyState title="No job targets yet" description="Add a job description and connect it to one of your active CVs to keep your search organized." /><div className="flex justify-center gap-3 pb-8"><Button variant="outline" onClick={() => { setSuccessMessage(null); setCreateOpen(true); }}><Plus className="h-4 w-4" /> Add a job</Button><Link href="/cvs" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-navy"><FileText className="h-4 w-4" /> Manage CVs</Link></div></section>
      )}

      <JobCreateModal
        open={createOpen}
        onClose={() => { if (!createMutation.isPending) setCreateOpen(false); }}
        cvs={(cvsQuery.data ?? []).filter((cv) => !cv.isTailored && !cv.isArchived)}
        cvsLoading={cvsQuery.isLoading}
        cvsError={cvsQuery.isError ? getApiErrorMessage(cvsQuery.error, 'CVs could not be loaded.') : null}
        mutation={createMutation}
      />
      <AppDialog
        open={Boolean(deleteTarget)}
        title="Remove this job?"
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        closeDisabled={deleteMutation.isPending}
      >
        <div className="space-y-5">
          <p className="text-sm leading-6 text-slate-600">
            Remove <span className="font-semibold text-charcoal">{deleteTarget?.jobTitle}</span> from your saved jobs? Jobs with saved analysis or related application materials cannot be removed.
          </p>
          {deleteError && <div role="alert"><ErrorAlert message={deleteError} /></div>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => {
                setDeleteTarget(null);
                setDeleteError(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!deleteTarget || deleteMutation.isPending}
              isLoading={deleteMutation.isPending}
              loadingText="Removing..."
              onClick={() => {
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
            >
              Remove job
            </Button>
          </div>
        </div>
      </AppDialog>
    </div>
  );
}

function JobCard({
  job,
  cv,
  onDelete,
  deleteDisabled,
}: {
  job: JobApplication;
  cv?: CvVersion;
  onDelete: () => void;
  deleteDisabled: boolean;
}) {
  const analyzed = job.status === 'analyzed';
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-navy/25">
      <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf2f8] text-navy"><BriefcaseBusiness className="h-5 w-5" /></span><div className="min-w-0 flex-1"><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${analyzed ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{analyzed ? 'Analyzed' : 'Draft'}</span><h2 className="mt-2 truncate text-lg font-semibold text-charcoal" title={job.jobTitle}>{job.jobTitle}</h2><p className="mt-0.5 truncate text-sm text-slate-600">{job.company || 'Company not provided'}</p></div></div>
      <div className="mt-5 space-y-3 text-sm">
        <p className="flex items-center gap-2 text-slate-500"><CalendarDays className="h-4 w-4 shrink-0" /> Added {formattedDate(job.createdAt)}</p>
        <p className="flex items-center gap-2 text-slate-500"><FileText className="h-4 w-4 shrink-0" /><span className="truncate">{cv?.title || `CV ${job.cvVersionId.slice(-6)}`}</span></p>
        {job.isAnalyzing && <p className="text-xs font-medium text-navy">Analysis in progress</p>}
      </div>
      {job.jobDescription && <p className="mt-4 line-clamp-3 whitespace-pre-line border-t border-slate-100 pt-3 text-sm leading-6 text-slate-600">{job.jobDescription}</p>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <Link href={`/jobs/${job.id}`} className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">View job details <ArrowUpRight className="h-4 w-4" /></Link>
        <Button type="button" variant="ghost" disabled={deleteDisabled || job.isAnalyzing} onClick={onDelete} className="min-h-9 px-3 text-xs text-rose-700 hover:bg-rose-50">
          <Trash2 aria-hidden="true" className="h-4 w-4" /> Remove
        </Button>
      </div>
    </article>
  );
}
