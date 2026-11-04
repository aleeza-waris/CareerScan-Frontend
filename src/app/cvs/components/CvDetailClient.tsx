'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, FileText, Save } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { getCv, updateCvText } from '@/lib/cvApi';
import type { ApiResponse, CvVersion } from '@/lib/types';
import { updateCvTextSchema, type UpdateCvTextFormValues } from '@/lib/validations/cv.schema';
import { CvPreviewModal } from './CvPreviewModal';
import { CvDownloadButton } from './CvDownloadButton';

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function formatFileSize(size?: number) {
  if (size === undefined || !Number.isFinite(size)) return 'Unavailable';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function formatCreatedAt(value?: string) {
  if (!value) return 'Unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export function CvDetailClient({ id }: { id: string }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const cvQuery = useQuery({
    queryKey: ['cvs', 'detail', id],
    queryFn: async () => responseData(await getCv(id)).resume,
    enabled: Boolean(id),
  });

  if (cvQuery.isLoading) return <LoadingSpinner label="Loading your CV..." className="min-h-[55vh]" />;
  if (cvQuery.isError || !cvQuery.data) {
    return <section className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-semibold text-charcoal">CV details could not load</h1><ErrorAlert message={getApiErrorMessage(cvQuery.error, 'Check your connection and retry.')} /><Button variant="outline" onClick={() => void cvQuery.refetch()}>Try again</Button></section>;
  }

  return <CvDetail cv={cvQuery.data} onPreview={() => setPreviewOpen(true)} previewOpen={previewOpen} onClosePreview={() => setPreviewOpen(false)} />;
}

function CvDetail({ cv, onPreview, previewOpen, onClosePreview }: { cv: CvVersion; onPreview: () => void; previewOpen: boolean; onClosePreview: () => void }) {
  const queryClient = useQueryClient();
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const form = useForm<UpdateCvTextFormValues>({
    resolver: zodResolver(updateCvTextSchema),
    defaultValues: { extractedText: cv.extractedText ?? '' },
    mode: 'onSubmit',
  });
  const formIsDirty = form.formState.isDirty;
  const resetForm = form.reset;
  const extractedText = useWatch({ control: form.control, name: 'extractedText' }) ?? '';
  const extractedTextField = form.register('extractedText');
  useEffect(() => {
    if (!formIsDirty) resetForm({ extractedText: cv.extractedText ?? '' });
  }, [cv.extractedText, formIsDirty, resetForm]);

  const updateMutation = useMutation({
    mutationFn: async (values: UpdateCvTextFormValues) => responseData(await updateCvText(cv.id, values.extractedText)),
    onSuccess: async (updated) => {
      queryClient.setQueryData<CvVersion>(['cvs', 'detail', cv.id], (current) => current ? { ...current, extractedText: updated.extractedText } : current);
      form.reset({ extractedText: updated.extractedText });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cvs', 'active'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  const canEdit = !cv.isTailored && !cv.isArchived;
  const submitForm = form.handleSubmit(
    (values) => {
      setValidationMessage(null);
      updateMutation.mutate(values);
    },
    (errors) => {
      const message = errors.extractedText?.message;
      if (!message) return;
      form.reset({ extractedText: cv.extractedText ?? '' });
      updateMutation.reset();
      setValidationMessage(`${message} Your saved CV text has been restored; no changes were made.`);
    },
  );
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/cvs" className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"><ArrowLeft className="h-4 w-4" /> Back to CVs</Link>
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start sm:justify-between sm:p-7">
        <div className="flex min-w-0 items-start gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#edf2f8] text-navy"><FileText className="h-6 w-6" /></span><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">{cv.isTailored ? 'Tailored CV' : cv.isArchived ? 'Archived CV' : 'Original CV'}</p><h1 className="mt-1 break-words text-2xl font-bold text-charcoal">{cv.title}</h1><p className="mt-1 break-all text-sm text-slate-500">{cv.filename}</p></div></div>
        <div className="flex flex-wrap gap-2">
          {cv.isTailored && <Link href={`/cvs/tailored/${cv.id}`} className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 px-4 text-sm font-medium text-navy">Tailored version details</Link>}
          {cv.format !== 'text' && <Button type="button" variant="outline" onClick={onPreview}><FileText className="h-4 w-4" /> Preview</Button>}
          {cv.format !== 'text' && <CvDownloadButton cv={cv} />}
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetaCard label="Format" value={cv.format.toUpperCase()} />
        <MetaCard label="File size" value={formatFileSize(cv.fileSize)} />
        <MetaCard label="Created" value={formatCreatedAt(cv.createdAt)} />
      </section>

      {canEdit ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="mb-4"><h2 className="text-lg font-semibold text-charcoal">Extracted CV text</h2><p className="mt-1 text-sm text-slate-500">Review and update the text used by CV workflows. This does not replace the original uploaded file.</p></div>
          {updateMutation.isError && <div className="mb-4"><ErrorAlert message={getApiErrorMessage(updateMutation.error, 'The extracted text could not be saved.')} /></div>}
          {validationMessage && <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{validationMessage}</p>}
          {updateMutation.isSuccess && !form.formState.isDirty && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Extracted text saved.</p>}
          <form onSubmit={submitForm} noValidate>
            <textarea {...extractedTextField} onChange={(event) => { extractedTextField.onChange(event); setValidationMessage(null); }} rows={20} maxLength={50000} aria-invalid={Boolean(form.formState.errors.extractedText)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 font-mono text-sm leading-6 text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><div>{form.formState.errors.extractedText?.message && <p className="text-xs text-rose-700">{form.formState.errors.extractedText.message}</p>}<p className="text-xs text-slate-500">{extractedText.length}/50,000 characters</p></div><Button type="submit" isLoading={updateMutation.isPending} disabled={!form.formState.isDirty || updateMutation.isPending}><Save className="h-4 w-4" /> Save extracted text</Button></div>
          </form>
        </section>
      ) : cv.format === 'text' ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold text-charcoal">CV content</h2><pre className="mt-4 whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-700">{cv.extractedText}</pre></section>
      ) : null}
      {previewOpen && <CvPreviewModal cv={cv} open onClose={onClosePreview} />}
    </div>
  );
}

function MetaCard({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 font-semibold text-charcoal">{value}</p></div>;
}
