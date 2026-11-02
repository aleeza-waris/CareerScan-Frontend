'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BriefcaseBusiness, CalendarDays, Mail, Plus, Trash2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { coverLetterGenerationSchema } from '@/lib/validations/document.schema';
import { Button } from '@/components/common/Button';
import { AppDialog } from '@/components/common/AppDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { deleteCoverLetter, generateCoverLetter, listCoverLetters } from '@/lib/coverLetterApi';
import { listCvs } from '@/lib/cvApi';
import { listJobs } from '@/lib/jobApi';
import type { ApiResponse, CoverLetter, CvVersion, JobApplication } from '@/lib/types';

type GenerateForm = { jobApplicationId: string };

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export function CoverLetterWorkspace() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [generateOpen, setGenerateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CoverLetter | null>(null);
  const coverLettersQuery = useQuery({
    queryKey: ['cover-letters'],
    queryFn: async () => responseData(await listCoverLetters()).coverLetters,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCoverLetter(id),
    onSuccess: async () => {
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['cover-letters'] });
    },
  });

  const coverLetters = coverLettersQuery.data ?? [];
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Your career workspace</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">Cover Letters</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Generate and refine job-specific letters using a saved job and its associated CV.</p>
        </div>
        <Button type="button" onClick={() => setGenerateOpen(true)}><Plus className="h-4 w-4" /> Generate Cover Letter</Button>
      </header>

      {coverLettersQuery.isLoading ? <CoverLetterSkeletons /> : coverLettersQuery.isError ? (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <ErrorAlert message={getApiErrorMessage(coverLettersQuery.error, 'Your cover letters could not be loaded.')} />
          <Button variant="outline" onClick={() => void coverLettersQuery.refetch()}>Try again</Button>
        </section>
      ) : coverLetters.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white px-5">
          <EmptyState title="No cover letters yet" description="Choose one of your saved jobs to generate a personalized cover letter from its associated CV." />
          <div className="flex justify-center pb-8"><Button onClick={() => setGenerateOpen(true)}><Plus className="h-4 w-4" /> Generate Cover Letter</Button></div>
        </section>
      ) : (
        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {coverLetters.map((coverLetter) => <CoverLetterCard key={coverLetter.id} coverLetter={coverLetter} onDelete={() => setDeleteTarget(coverLetter)} deleting={deleteMutation.isPending && deleteMutation.variables === coverLetter.id} deleteError={deleteMutation.isError && deleteMutation.variables === coverLetter.id ? getApiErrorMessage(deleteMutation.error, 'This cover letter could not be deleted.') : null} />)}
        </div>
      )}

      <GenerateCoverLetterModal open={generateOpen} onClose={() => setGenerateOpen(false)} onGenerated={(id) => router.push(`/cover-letters/${id}`)} />
      <AppDialog title="Delete this cover letter?" open={Boolean(deleteTarget)} closeDisabled={deleteMutation.isPending} onClose={() => setDeleteTarget(null)}>
        <p className="text-sm leading-6 text-slate-600">This permanently deletes the saved letter. Its job application and CV will remain in your workspace.</p>
        {deleteMutation.isError && <div className="mt-4"><ErrorAlert message={getApiErrorMessage(deleteMutation.error, 'The cover letter could not be deleted.')} /></div>}
        <div className="mt-6 flex justify-end gap-2"><Button variant="outline" disabled={deleteMutation.isPending} onClick={() => setDeleteTarget(null)}>Keep letter</Button><Button className="bg-rose-700 hover:bg-rose-800" disabled={deleteMutation.isPending} isLoading={deleteMutation.isPending} loadingText="Deleting..." onClick={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget.id); }}>Delete letter</Button></div>
      </AppDialog>
    </div>
  );
}

function CoverLetterSkeletons() {
  return <section aria-label="Loading saved cover letters" aria-busy="true" className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-start gap-3"><span className="h-11 w-11 rounded-xl bg-slate-100" /><div className="min-w-0 flex-1 space-y-2"><div className="h-4 w-3/4 rounded bg-slate-100" /><div className="h-3 w-1/2 rounded bg-slate-100" /></div></div><div className="mt-6 h-3 w-2/3 rounded bg-slate-100" /><div className="mt-5 h-9 rounded-lg bg-slate-100" /></div>)}</section>;
}

function CoverLetterCard({ coverLetter, onDelete, deleting, deleteError }: { coverLetter: CoverLetter; onDelete: () => void; deleting: boolean; deleteError: string | null }) {
  const job = coverLetter.job;
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff1eb] text-coral"><Mail aria-hidden="true" className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-semibold text-charcoal">{job?.jobTitle ? `Cover letter for ${job.jobTitle}` : 'Cover letter'}</h2>
          {job?.company && <p className="mt-1 break-words text-sm text-slate-600">{job.company}</p>}
        </div>
      </div>
      <p className="mt-5 flex items-center gap-2 text-xs text-slate-500"><CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0" /> Updated {formatDate(coverLetter.updatedAt || coverLetter.createdAt)}</p>
      {job && <p className="mt-2 flex min-w-0 items-center gap-2 text-xs text-slate-500"><BriefcaseBusiness aria-hidden="true" className="h-4 w-4 shrink-0" /><span className="truncate">Saved job: {job.jobTitle}</span></p>}
      <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <Link href={`/cover-letters/${coverLetter.id}`} className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">Open letter</Link>
        <Button type="button" variant="ghost" disabled={deleting} isLoading={deleting} onClick={onDelete} className="ml-auto min-h-10 px-3 text-sm text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> Delete</Button>
      </div>
      {deleteError && <div className="mt-3"><ErrorAlert message={deleteError} /></div>}
    </article>
  );
}

function GenerateCoverLetterModal({ open, onClose, onGenerated }: { open: boolean; onClose: () => void; onGenerated: (id: string) => void | Promise<void> }) {
  const queryClient = useQueryClient();
  const jobsQuery = useQuery({ queryKey: ['jobs'], queryFn: async () => responseData(await listJobs()).jobs, enabled: open });
  const cvsQuery = useQuery({ queryKey: ['cvs', 'active'], queryFn: async () => responseData(await listCvs()).resumes, enabled: open });
  const form = useForm<GenerateForm>({ resolver: zodResolver(coverLetterGenerationSchema), defaultValues: { jobApplicationId: '' } });
  const selectedJobId = useWatch({ control: form.control, name: 'jobApplicationId' });
  const activeCvIds = new Set((cvsQuery.data ?? []).filter((cv) => !cv.isTailored && !cv.isArchived).map((cv) => cv.id));
  const eligibleJobs = (jobsQuery.data ?? []).filter((job) => activeCvIds.has(job.cvVersionId));
  const cvById = new Map((cvsQuery.data ?? []).map((cv) => [cv.id, cv]));
  const generateMutation = useMutation({
    mutationFn: async (jobApplicationId: string) => responseData(await generateCoverLetter(jobApplicationId)).coverLetter,
    onSuccess: async (coverLetter) => {
      await queryClient.invalidateQueries({ queryKey: ['cover-letters'] });
      await onGenerated(coverLetter.id);
    },
  });

  const reset = form.reset;
  const resetGeneration = generateMutation.reset;
  useEffect(() => {
    if (open) {
      reset({ jobApplicationId: '' });
      resetGeneration();
    }
  }, [open, reset, resetGeneration]);

  return (
    <AppDialog title="Generate a cover letter" open={open} closeDisabled={generateMutation.isPending} onClose={onClose}>
      <form onSubmit={form.handleSubmit((values) => generateMutation.mutate(values.jobApplicationId))} noValidate className="space-y-5 pt-2">
        <p className="text-sm leading-6 text-slate-600">Choose a saved job to create a personalized letter using the CV linked to that job.</p>
        {jobsQuery.isLoading || cvsQuery.isLoading ? <LoadingSpinner className="min-h-28" /> : jobsQuery.isError || cvsQuery.isError ? <div className="space-y-3"><ErrorAlert message={getApiErrorMessage(jobsQuery.error ?? cvsQuery.error, 'Saved jobs and CVs could not be loaded.')} /><Button type="button" variant="outline" onClick={() => { void jobsQuery.refetch(); void cvsQuery.refetch(); }}>Retry</Button></div> : eligibleJobs.length ? (
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">Saved job and associated CV</span><select {...form.register('jobApplicationId')} disabled={generateMutation.isPending} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"><option value="">Choose a saved job</option>{eligibleJobs.map((job) => <option key={job.id} value={job.id}>{job.jobTitle} — {job.company || 'Company not provided'} · {cvById.get(job.cvVersionId)?.title || 'Associated CV unavailable'}</option>)}</select>{form.formState.errors.jobApplicationId?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.jobApplicationId.message}</span>}</label>
        ) : <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">There are no saved jobs linked to an active original CV. Add a job in Job Applications first.</div>}
        {selectedJobId && <SelectedJobDetails job={eligibleJobs.find((job) => job.id === selectedJobId)} cv={cvById.get(eligibleJobs.find((job) => job.id === selectedJobId)?.cvVersionId || '')} />}
        {generateMutation.isError && <ErrorAlert message={getApiErrorMessage(generateMutation.error, 'The cover letter could not be generated. Please retry.')} />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={generateMutation.isPending} onClick={onClose}>Cancel</Button><Button type="submit" disabled={!eligibleJobs.length || generateMutation.isPending} isLoading={generateMutation.isPending} loadingText="Generating...">Generate Cover Letter</Button></div>
      </form>
    </AppDialog>
  );
}

function SelectedJobDetails({ job, cv }: { job?: JobApplication; cv?: CvVersion }) {
  if (!job) return null;
  return <div className="rounded-xl bg-[#f7f8fb] p-4 text-sm"><p className="font-semibold text-charcoal">{job.jobTitle} at {job.company}</p><p className="mt-1 text-slate-600">Using: {cv?.title || 'Associated CV'}</p><p className="mt-3 line-clamp-3 whitespace-pre-line text-xs leading-5 text-slate-500">{job.jobDescription}</p></div>;
}

