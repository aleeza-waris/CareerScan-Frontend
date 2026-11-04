'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from 'antd';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BriefcaseBusiness, FileText, WandSparkles } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { listCvs } from '@/lib/cvApi';
import { generateTailoredCv } from '@/lib/tailorApi';
import { listJobs } from '@/lib/jobApi';
import type { ApiResponse } from '@/lib/types';
import { tailoredCvGenerationSchema } from '@/lib/validations/document.schema';

type GenerateTailoredCvForm = { cvVersionId: string; jobApplicationId: string };

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

export function TailoredCvGenerateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const cvsQuery = useQuery(
    { queryKey: ['cvs', 'active'], 
      queryFn: async () => responseData(await listCvs()).resumes, enabled: open });
  const jobsQuery = useQuery(
    { queryKey: ['jobs'],
       queryFn: async () => responseData(await listJobs()).jobs, enabled: open });
  const form = useForm<GenerateTailoredCvForm>(
    { resolver: zodResolver(tailoredCvGenerationSchema), 
      defaultValues: { cvVersionId: '', jobApplicationId: '' } });
  const selectedCvId = useWatch({ control: form.control, name: 'cvVersionId' });
  const selectedJobId = useWatch({ control: form.control, name: 'jobApplicationId' });
  const eligibleCvs = (cvsQuery.data ?? []).filter((cv) => !cv.isArchived && !cv.isTailored);
  const eligibleJobs = (jobsQuery.data ?? []).filter((job) => job.cvVersionId === selectedCvId);
  const selectedCv = eligibleCvs.find((cv) => cv.id === selectedCvId);
  const selectedJob = eligibleJobs.find((job) => job.id === selectedJobId);

  const generateMutation = useMutation({
    mutationFn: async ({ cvVersionId, jobApplicationId }: GenerateTailoredCvForm) => responseData(await generateTailoredCv(cvVersionId, jobApplicationId)).cvVersion,
    onSuccess: async (tailoredCv) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cvs', 'tailored'] }),
        queryClient.invalidateQueries({ queryKey: ['cvs', 'active'] }),
      ]);
      router.push(`/cvs/tailored/${tailoredCv.id}`);
      onClose();
    },
  });

  const reset = form.reset;
  const resetGeneration = generateMutation.reset;
  useEffect(() => {
    if (open) {
      reset({ cvVersionId: '', jobApplicationId: '' });
      resetGeneration();
    }
  }, [open, reset, resetGeneration]);

  function selectCv(event: React.ChangeEvent<HTMLSelectElement>, onChange: (value: string) => void) {
    onChange(event.target.value);
    form.setValue('jobApplicationId', '', { shouldDirty: true, shouldValidate: true });
  }

  return (
    <Modal title="Generate a tailored CV" open={open} onCancel={() => { if (!generateMutation.isPending) onClose(); }} footer={null} width={680} destroyOnHidden>
      <form onSubmit={form.handleSubmit((values) => generateMutation.mutate(values))} noValidate className="space-y-5 pt-2">
        <p className="text-sm leading-6 text-slate-600">Choose an active original CV and a job target created from that same CV. The generated structured document will be saved to your account.</p>
        {cvsQuery.isLoading || jobsQuery.isLoading ? <LoadingSpinner className="min-h-32" /> : cvsQuery.isError || jobsQuery.isError ? (
          <div className="space-y-3"><ErrorAlert message={getApiErrorMessage(cvsQuery.error ?? jobsQuery.error, 'Your CVs and jobs could not be loaded.')} /><Button type="button" variant="outline" onClick={() => { void cvsQuery.refetch(); void jobsQuery.refetch(); }}>Retry</Button></div>
        ) : eligibleCvs.length ? <>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">Original CV</span><select {...form.register('cvVersionId')} onChange={(event) => selectCv(event, (value) => form.setValue('cvVersionId', value, { shouldDirty: true, shouldValidate: true }))} disabled={generateMutation.isPending} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"><option value="">Choose an active original CV</option>{eligibleCvs.map((cv) => <option key={cv.id} value={cv.id}>{cv.title} · {cv.filename}</option>)}</select>{form.formState.errors.cvVersionId?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.cvVersionId.message}</span>}</label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">Saved job linked to this CV</span><select {...form.register('jobApplicationId')} disabled={!selectedCvId || !eligibleJobs.length || generateMutation.isPending} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"><option value="">{selectedCvId ? eligibleJobs.length ? 'Choose a saved job' : 'No saved jobs for this CV' : 'Choose a CV first'}</option>{eligibleJobs.map((job) => <option key={job.id} value={job.id}>{job.jobTitle} — {job.company || 'Company not provided'} ({job.status})</option>)}</select>{form.formState.errors.jobApplicationId?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.jobApplicationId.message}</span>}</label>
          {selectedCv && selectedJob && <div className="grid gap-3 rounded-xl bg-[#f7f8fb] p-4 text-sm sm:grid-cols-2"><p className="flex min-w-0 items-start gap-2 text-slate-700"><FileText aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-navy" /><span className="min-w-0 break-words"><span className="block text-xs text-slate-500">Source CV</span>{selectedCv.title}</span></p><p className="flex min-w-0 items-start gap-2 text-slate-700"><BriefcaseBusiness aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-navy" /><span className="min-w-0 break-words"><span className="block text-xs text-slate-500">Target job</span>{selectedJob.jobTitle} at {selectedJob.company}</span></p></div>}
          {!selectedCvId && jobsQuery.data?.length === 0 && <p className="text-sm text-slate-500">Add a saved job before generating a tailored CV.</p>}
        </> : <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">There are no active original CVs available. Upload or create a CV before generating a tailored version.</div>}
        {generateMutation.isError && <ErrorAlert message={getApiErrorMessage(generateMutation.error, 'The tailored CV could not be generated. Please retry.')} />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={generateMutation.isPending} onClick={onClose}>Cancel</Button><Button type="submit" disabled={!selectedCv || !selectedJob || generateMutation.isPending} isLoading={generateMutation.isPending} loadingText="Generating..."><WandSparkles className="h-4 w-4" /> Generate Tailored CV</Button></div>
      </form>
    </Modal>
  );
}
