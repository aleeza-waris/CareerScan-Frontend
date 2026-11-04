'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Modal } from 'antd';
import { zodResolver } from '@hookform/resolvers/zod';
import { type UseMutationResult } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { getApiErrorMessage } from '@/lib/api';
import type { CreatedJob, CvVersion } from '@/lib/types';
import { jobSchema, type JobFormInput, type JobFormValues } from '@/lib/validations/job.schema';

export function JobCreateModal({
  open,
  onClose,
  cvs,
  cvsLoading,
  cvsError,
  mutation,
  defaultCvVersionId = '',
}: {
  open: boolean;
  onClose: () => void;
  cvs: CvVersion[];
  cvsLoading: boolean;
  cvsError: string | null;
  mutation: UseMutationResult<CreatedJob, Error, JobFormValues>;
  defaultCvVersionId?: string;
}) {
  const form = useForm<JobFormInput, unknown, JobFormValues>({
    resolver: zodResolver(jobSchema),
    defaultValues: { cvVersionId: defaultCvVersionId, jobTitle: '', company: '', jobDescription: '' },
    mode: 'onSubmit',
  });
  const resetForm = form.reset;
  const resetMutation = mutation.reset;
  const description = useWatch({ control: form.control, name: 'jobDescription' }) ?? '';

  useEffect(() => {
    if (open) {
      resetForm({ cvVersionId: defaultCvVersionId, jobTitle: '', company: '', jobDescription: '' });
      resetMutation();
    }
  }, [defaultCvVersionId, open, resetForm, resetMutation]);

  return (
    <Modal title="Add a job target" open={open} onCancel={onClose} footer={null} width={680} destroyOnHidden>
      <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate className="space-y-4 pt-2">
        {cvsError && <ErrorAlert message={cvsError} />}
        {!cvsLoading && !cvsError && !cvs.length && (
          <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            Add an active CV before saving a job target. <Link href="/cvs" className="font-semibold underline">Go to My CVs</Link>
          </div>
        )}
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-charcoal">CV for this job</span>
          <select
            {...form.register('cvVersionId')}
            disabled={cvsLoading || !cvs.length || mutation.isPending}
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
          >
            <option value="">Select an active CV</option>
            {cvs.map((cv) => <option key={cv.id} value={cv.id}>{cv.title} — {cv.filename}</option>)}
          </select>
          {form.formState.errors.cvVersionId?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.cvVersionId.message}</span>}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-charcoal">Job title</span>
            <input {...form.register('jobTitle')} autoComplete="organization-title" disabled={mutation.isPending} className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
            {form.formState.errors.jobTitle?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.jobTitle.message}</span>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-charcoal">Company <span className="font-normal text-slate-500">(optional)</span></span>
            <input {...form.register('company')} autoComplete="organization" disabled={mutation.isPending} className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
            {form.formState.errors.company?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.company.message}</span>}
          </label>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-charcoal">Job description</span>
          <textarea {...form.register('jobDescription')} rows={10} maxLength={50000} disabled={mutation.isPending} placeholder="Paste the complete job description" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm leading-6 outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
          <span className="mt-1 block text-right text-xs text-slate-500">{description.trim() ? description.trim().split(/\s+/).filter(Boolean).length : 0} words · {description.length}/50,000 characters · minimum 50 words</span>
          {form.formState.errors.jobDescription?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.jobDescription.message}</span>}
        </label>
        {mutation.isError && <div role="alert"><ErrorAlert message={getApiErrorMessage(mutation.error, 'We could not save this job. Check the details and try again.')} /></div>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={cvsLoading || !cvs.length || mutation.isPending} isLoading={mutation.isPending} loadingText="Saving...">Save job</Button>
        </div>
      </form>
    </Modal>
  );
}
