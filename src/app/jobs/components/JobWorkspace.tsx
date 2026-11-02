'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Modal } from 'antd';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, FileText, Plus } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { listCvs } from '@/lib/cvApi';
import { createJob, listJobs } from '@/lib/jobApi';
import type { ApiResponse, CreatedJob, CvVersion, JobApplication } from '@/lib/types';
import { jobSchema, type JobFormInput, type JobFormValues } from '@/lib/validations/job.schema';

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
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);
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
      setCreatedMessage(`“${createdJob.jobTitle}” was added to your job targets.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['jobs'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  const cvById = new Map((cvsQuery.data ?? []).map((cv) => [cv.id, cv]));
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Your career workspace</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">Job applications</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Save target roles with the CV you plan to use, then review each job and its available analysis.</p></div>
        <Button type="button" onClick={() => { setCreatedMessage(null); setCreateOpen(true); }}><Plus className="h-4 w-4" /> Add a job</Button>
      </header>

      {createdMessage && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">{createdMessage}</p>}
      {cvsQuery.isError && <ErrorAlert message="The saved CV list could not load, so job-to-CV labels may be unavailable." />}
      {jobsQuery.isLoading ? <LoadingSpinner className="min-h-64" /> : jobsQuery.isError ? (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"><ErrorAlert message={getApiErrorMessage(jobsQuery.error, 'Your job applications could not be loaded.')} /><Button variant="outline" onClick={() => void jobsQuery.refetch()}>Try again</Button></section>
      ) : jobsQuery.data?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {jobsQuery.data.map((job) => <JobCard key={job.id} job={job} cv={cvById.get(job.cvVersionId)} />)}
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white px-5"><EmptyState title="No job targets yet" description="Add a job description and connect it to one of your active CVs to keep your search organized." /><div className="flex justify-center gap-3 pb-8"><Button variant="outline" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Add a job</Button><Link href="/cvs" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-navy"><FileText className="h-4 w-4" /> Manage CVs</Link></div></section>
      )}

      <CreateJobModal
        open={createOpen}
        onClose={() => { if (!createMutation.isPending) setCreateOpen(false); }}
        cvs={(cvsQuery.data ?? []).filter((cv) => !cv.isTailored && !cv.isArchived)}
        cvsLoading={cvsQuery.isLoading}
        cvsError={cvsQuery.isError ? getApiErrorMessage(cvsQuery.error, 'CVs could not be loaded.') : null}
        mutation={createMutation}
      />
    </div>
  );
}

function JobCard({ job, cv }: { job: JobApplication; cv?: CvVersion }) {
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
      <div className="mt-auto border-t border-slate-100 pt-4"><Link href={`/jobs/${job.id}`} className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">View job details <ArrowUpRight className="h-4 w-4" /></Link></div>
    </article>
  );
}

function CreateJobModal({
  open,
  onClose,
  cvs,
  cvsLoading,
  cvsError,
  mutation,
}: {
  open: boolean;
  onClose: () => void;
  cvs: CvVersion[];
  cvsLoading: boolean;
  cvsError: string | null;
  mutation: UseMutationResult<CreatedJob, Error, JobFormValues>;
}) {
  const form = useForm<JobFormInput, unknown, JobFormValues>({ resolver: zodResolver(jobSchema), defaultValues: { cvVersionId: '', jobTitle: '', company: '', jobDescription: '' }, mode: 'onSubmit' });
  const resetForm = form.reset;
  const description = useWatch({ control: form.control, name: 'jobDescription' }) ?? '';
  useEffect(() => {
    if (open) resetForm({ cvVersionId: '', jobTitle: '', company: '', jobDescription: '' });
  }, [open, resetForm]);
  return (
    <Modal title="Add a job target" open={open} onCancel={onClose} footer={null} width={680} destroyOnHidden>
      <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate className="space-y-4 pt-2">
        {cvsError && <ErrorAlert message={cvsError} />}
        {!cvsLoading && !cvsError && !cvs.length && <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Add an active CV before saving a job target. <Link href="/cvs" className="font-semibold underline">Go to My CVs</Link></div>}
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">CV for this job</span><select {...form.register('cvVersionId')} disabled={cvsLoading || !cvs.length} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"><option value="">Select an active CV</option>{cvs.map((cv) => <option key={cv.id} value={cv.id}>{cv.title} — {cv.filename}</option>)}</select>{form.formState.errors.cvVersionId?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.cvVersionId.message}</span>}</label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">Job title</span><input {...form.register('jobTitle')} autoComplete="organization-title" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />{form.formState.errors.jobTitle?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.jobTitle.message}</span>}</label><label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">Company <span className="font-normal text-slate-500">(optional)</span></span><input {...form.register('company')} autoComplete="organization" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />{form.formState.errors.company?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.company.message}</span>}</label></div>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">Job description</span><textarea {...form.register('jobDescription')} rows={10} maxLength={50000} placeholder="Paste the complete job description" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm leading-6 outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" /><span className="mt-1 block text-right text-xs text-slate-500">{description.trim() ? description.trim().split(/\s+/).filter(Boolean).length : 0} words · {description.length}/50,000 characters · minimum 50 words</span>{form.formState.errors.jobDescription?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.jobDescription.message}</span>}</label>
        {mutation.isError && <ErrorAlert message={getApiErrorMessage(mutation.error, 'The job could not be saved. Please try again.')} />}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button><Button type="submit" disabled={cvsLoading || !cvs.length || mutation.isPending} isLoading={mutation.isPending} loadingText="Saving...">Save job</Button></div>
      </form>
    </Modal>
  );
}
