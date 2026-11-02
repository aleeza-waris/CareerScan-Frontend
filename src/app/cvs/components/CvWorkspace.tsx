'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Modal, Progress } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, BriefcaseBusiness, FileText, Plus, RotateCcw, Trash2, Upload, WandSparkles } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { archiveCv, createManualCv, deleteCv, deleteTailoredCv, listArchivedCvs, listCvs, listTailoredCvs, restoreCv, uploadCv } from '@/lib/cvApi';
import { listJobs } from '@/lib/jobApi';
import type { ApiResponse, CvVersion, TailoredCv } from '@/lib/types';
import { manualCvSchema, type ManualCvFormValues } from '@/lib/validations/cv.schema';
import { CvPreviewModal } from './CvPreviewModal';
import { CvDownloadButton } from './CvDownloadButton';
import { TailoredCvGenerateModal } from './TailoredCvGenerateModal';

type WorkspaceTab = 'active' | 'archived' | 'tailored';
type DeleteTarget = { id: string; title: string; tailored: boolean };

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function getUploadErrorMessage(error: unknown) {
  const message = getApiErrorMessage(error, '');
  const normalized = message.toLowerCase();

  if (normalized.includes('10 mb') || normalized.includes('file size') || normalized.includes('too large')) {
    return 'Your file exceeds the 10 MB limit.';
  }
  if (normalized.includes('character limit') || normalized.includes('50,000')) {
    return 'This document is too long to process. Please upload a shorter version.';
  }
  if (
    normalized.includes('no extractable text') ||
    normalized.includes('scanned') ||
    normalized.includes('ocr') ||
    normalized.includes('without a text layer') ||
    normalized.includes('invalid pdf') ||
    normalized.includes('could not parse')
  ) {
    return "We couldn't extract readable text. Please upload a text-based PDF or DOCX.";
  }
  if (
    normalized.includes('only pdf') ||
    normalized.includes('pdf or docx') ||
    normalized.includes('file content does not match') ||
    normalized.includes('file type') ||
    normalized.includes('invalid docx') ||
    normalized.includes('determine file type')
  ) {
    return 'Please upload a PDF or DOCX file.';
  }
  return 'The CV could not be uploaded. Please try again.';
}

function formatDate(value?: string | null) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

function formatSize(size?: number) {
  if (size === undefined || !Number.isFinite(size)) return 'Size unavailable';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function CvWorkspace() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedView = searchParams.get('view');
  const tab: WorkspaceTab = requestedView === 'archived' || requestedView === 'tailored' ? requestedView : 'active';
  const [uploadOpen, setUploadOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewCv, setPreviewCv] = useState<CvVersion | null>(null);
  const [tailoredGenerateOpen, setTailoredGenerateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const activeQuery = useQuery({
    queryKey: ['cvs', 'active'],
    queryFn: async () => responseData(await listCvs()).resumes,
  });
  const archivedQuery = useQuery({
    queryKey: ['cvs', 'archived'],
    queryFn: async () => responseData(await listArchivedCvs()).resumes,
    enabled: tab === 'archived',
  });
  const tailoredQuery = useQuery({
    queryKey: ['cvs', 'tailored'],
    queryFn: async () => responseData(await listTailoredCvs()).tailoredCvs,
    enabled: tab === 'tailored',
  });
  const tailoredJobsQuery = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => responseData(await listJobs()).jobs,
    enabled: tab === 'tailored',
  });

  async function refreshWorkspace() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cvs'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['jobs'] }),
    ]);
  }

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadCv(file, setUploadProgress),
    onSuccess: async (response) => {
      responseData(response);
      setUploadOpen(false);
      setSelectedFile(null);
      setUploadProgress(0);
      setUploadError(null);
      await refreshWorkspace();
    },
    onError: (error) => setUploadError(getUploadErrorMessage(error)),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => archiveCv(id),
    onSuccess: refreshWorkspace,
  });
  const restoreMutation = useMutation({
    mutationFn: (id: string) => restoreCv(id),
    onSuccess: refreshWorkspace,
  });
  const deleteMutation = useMutation({
    mutationFn: async (target: DeleteTarget) => {
      if (target.tailored) {
        await deleteTailoredCv(target.id);
        return;
      }
      const response = await deleteCv(target.id);
      if (!response.data.success) throw new Error(response.data.error);
    },
    onSuccess: async () => {
      setDeleteTarget(null);
      await refreshAfterDelete();
    },
    onError: refreshAfterDelete,
  });

  async function refreshAfterDelete() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cvs'] }),
      queryClient.invalidateQueries({ queryKey: ['jobs'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['analyses'] }),
      queryClient.invalidateQueries({ queryKey: ['cover-letters'] }),
    ]);
  }

  const activeCvs = activeQuery.data ?? [];
  const rows = tab === 'active' ? activeCvs : tab === 'archived' ? archivedQuery.data ?? [] : tailoredQuery.data ?? [];
  const listQuery = tab === 'active' ? activeQuery : tab === 'archived' ? archivedQuery : tailoredQuery;
  const isBusy = archiveMutation.isPending || restoreMutation.isPending || deleteMutation.isPending;

  function selectTab(nextTab: WorkspaceTab) {
    if (nextTab === tab && (nextTab !== 'active' || !searchParams.has('view'))) return;
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === 'active') params.delete('view');
    else params.set('view', nextTab);
    const query = params.toString();
    router.push(query ? `/cvs?${query}` : '/cvs', { scroll: false });
  }

  function selectUploadFile(file?: File) {
    setSelectedFile(file ?? null);
    setUploadError(null);
    if (!file) return;
    const extension = file.name.split('.').pop()?.toLowerCase();
    const validExtension = extension === 'pdf' || extension === 'docx';
    const validMime = !file.type || file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (!validExtension || !validMime) {
      setUploadError('Please upload a PDF or DOCX file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Your file exceeds the 10 MB limit.');
      return;
    }
  }

  function submitUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile || uploadError || uploadMutation.isPending) return;
    setUploadProgress(0);
    uploadMutation.mutate(selectedFile);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Your career workspace</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">My CVs</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Manage your original resumes, archived versions, and job-specific tailored CVs in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === 'tailored' && <Button type="button" variant="outline" onClick={() => setTailoredGenerateOpen(true)}><WandSparkles aria-hidden="true" className="h-4 w-4" /> Generate tailored CV</Button>}
          <Button type="button" variant="outline" onClick={() => setManualOpen(true)}><Plus aria-hidden="true" className="h-4 w-4" /> Create manually</Button>
          <Button type="button" onClick={() => { setUploadOpen(true); setUploadError(null); }}><Upload aria-hidden="true" className="h-4 w-4" /> Upload a CV</Button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="CV categories">
        {([['active', 'Active CVs'], ['archived', 'Archived CVs'], ['tailored', 'Tailored CVs']] as const).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => selectTab(value)} className={`min-h-10 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral ${tab === value ? 'bg-navy text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-navy/30 hover:text-navy'}`}>
            {label}
          </button>
        ))}
      </div>

      {listQuery.isLoading ? <LoadingSpinner className="min-h-64" /> : listQuery.isError ? (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <ErrorAlert message={getApiErrorMessage(listQuery.error, 'Your CVs could not be loaded. Check your connection and retry.')} />
          <Button variant="outline" onClick={() => void listQuery.refetch()}>Try again</Button>
        </section>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5">
          <EmptyState
            title={tab === 'active' ? 'Start with your first CV' : tab === 'archived' ? 'No archived CVs' : 'No tailored CVs yet'}
            description={tab === 'active' ? 'Upload a PDF or DOCX, or create a text CV to get your career workspace ready.' : tab === 'archived' ? 'Archived CVs stay here until you restore or permanently delete them.' : 'Tailored versions created by supported workflows will appear here.'}
          />
          {tab === 'active' && <div className="flex flex-wrap justify-center gap-2 pb-8"><Button variant="outline" onClick={() => setManualOpen(true)}><Plus className="h-4 w-4" /> Create manually</Button><Button onClick={() => setUploadOpen(true)}><Upload className="h-4 w-4" /> Upload CV</Button></div>}
          {tab === 'tailored' && <div className="flex justify-center pb-8"><Button onClick={() => setTailoredGenerateOpen(true)}><WandSparkles className="h-4 w-4" /> Generate tailored CV</Button></div>}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tab !== 'tailored' ? (rows as CvVersion[]).map((cv) => (
            <article key={cv.id} className={`flex min-w-0 flex-col rounded-2xl border bg-white p-5 shadow-sm ${tab === 'archived' ? 'border-slate-200 opacity-90' : 'border-slate-200 hover:border-navy/30'}`}>
              <div className="flex items-start gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${cv.isTailored ? 'bg-coral/10 text-coral' : 'bg-[#edf2f8] text-navy'}`}><FileText aria-hidden="true" className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-semibold text-charcoal" title={cv.title}>{cv.title}</h2>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cv.isTailored ? 'bg-coral/10 text-coral-dark' : tab === 'archived' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-800'}`}>{cv.isTailored ? 'Tailored' : tab === 'archived' ? 'Archived' : 'Original'}</span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500" title={cv.filename}>{cv.filename}</p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <div><dt className="text-slate-500">Format</dt><dd className="mt-1 font-semibold uppercase text-charcoal">{cv.format}</dd></div>
                <div><dt className="text-slate-500">File size</dt><dd className="mt-1 font-semibold text-charcoal">{formatSize(cv.fileSize)}</dd></div>
                <div className="col-span-2"><dt className="text-slate-500">{tab === 'archived' ? 'Archived' : 'Added'}</dt><dd className="mt-1 font-semibold text-charcoal">{formatDate(tab === 'archived' ? cv.archivedAt : cv.createdAt)}</dd></div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Link href={`/cvs/${cv.id}`} className="inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">View details</Link>
                {cv.format !== 'text' && <Button type="button" variant="ghost" onClick={() => setPreviewCv(cv)} className="min-h-9 px-3 text-xs text-navy"><FileText className="h-4 w-4" /> Preview</Button>}
                {cv.format !== 'text' && <CvDownloadButton cv={cv} variant="ghost" className="min-h-9 px-3 text-xs text-navy" />}
                {tab === 'active' && !cv.isTailored && <Button type="button" variant="ghost" disabled={isBusy} onClick={() => archiveMutation.mutate(cv.id)} className="min-h-9 px-3 text-xs text-navy"><Archive className="h-4 w-4" /> Archive</Button>}
                {tab === 'archived' && <Button type="button" variant="ghost" disabled={isBusy} onClick={() => restoreMutation.mutate(cv.id)} className="min-h-9 px-3 text-xs text-navy"><RotateCcw className="h-4 w-4" /> Restore</Button>}
                <Button type="button" variant="ghost" disabled={isBusy} onClick={() => setDeleteTarget({ id: cv.id, title: cv.title, tailored: Boolean(cv.isTailored) })} className="min-h-9 px-3 text-xs text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> Delete</Button>
              </div>
              {archiveMutation.isError && archiveMutation.variables === cv.id && <div className="mt-3"><ErrorAlert message={getApiErrorMessage(archiveMutation.error, 'This CV could not be archived.')} /></div>}
              {restoreMutation.isError && restoreMutation.variables === cv.id && <div className="mt-3"><ErrorAlert message={getApiErrorMessage(restoreMutation.error, 'This CV could not be restored.')} /></div>}
            </article>
          )) : (rows as TailoredCv[]).map((cv) => (
            <article key={cv.id} className="flex min-w-0 flex-col rounded-2xl border border-coral/20 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-coral/10 text-coral"><FileText className="h-5 w-5" /></span><div className="min-w-0"><span className="rounded-full bg-coral/10 px-2 py-0.5 text-[11px] font-semibold text-coral-dark">Tailored version</span><h2 className="mt-2 truncate font-semibold text-charcoal">{cv.title}</h2><p className="mt-1 text-xs text-slate-500">Created {formatDate(cv.tailoredAt || cv.createdAt)}</p></div></div>
              <div className="mt-4 space-y-1 text-xs text-slate-600"><p className="break-words">Source CV: {cv.title}</p><p className="break-words">Target job: {tailoredJobsQuery.data?.find((job) => job.id === cv.jobApplicationId)?.jobTitle || 'Saved job'}</p></div>
              <p className="mt-4 text-sm text-slate-600">Format: <span className="font-semibold uppercase text-charcoal">{cv.format}</span> <span className="mx-1">·</span> {formatSize(cv.fileSize)}</p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Link href={`/cvs/tailored/${cv.id}`} className="inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">View version</Link>
                <Link href={`/cvs/${cv.originalCvVersionId}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"><FileText className="h-3.5 w-3.5" /> Source CV</Link>
                <Link href={`/jobs/${cv.jobApplicationId}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"><BriefcaseBusiness className="h-3.5 w-3.5" /> Related job</Link>
                <Button type="button" variant="ghost" disabled={isBusy} onClick={() => setDeleteTarget({ id: cv.id, title: cv.title, tailored: true })} className="min-h-9 px-3 text-xs text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> Delete</Button>
              </div>
              {deleteMutation.isError && deleteMutation.variables?.id === cv.id && <div className="mt-3"><ErrorAlert message={getApiErrorMessage(deleteMutation.error, 'This tailored CV could not be deleted.')} /></div>}
            </article>
          ))}
        </div>
      )}

      {tab === 'active' && activeQuery.isError && <div role="alert"><ErrorAlert message="The CV picker could not load the active CV list." /></div>}
      <Modal title="Upload a CV" open={uploadOpen} onCancel={() => { if (!uploadMutation.isPending) setUploadOpen(false); }} footer={null} destroyOnHidden>
        <form onSubmit={submitUpload} className="space-y-4 pt-2">
          <label className="block rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
            <Upload aria-hidden="true" className="mx-auto h-6 w-6 text-navy" />
            <span className="mt-2 block text-sm font-semibold text-charcoal">Choose a PDF or DOCX resume</span>
            <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={uploadMutation.isPending} onChange={(event) => selectUploadFile(event.target.files?.[0])} className="mt-4 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-navy file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white" />
          </label>
          <p className="text-xs leading-5 text-slate-500">PDF or DOCX · Maximum 10 MB · Scanned PDFs without selectable text aren&apos;t supported.</p>
          {selectedFile && <p className="text-sm text-slate-600">Selected: <span className="font-medium text-charcoal">{selectedFile.name}</span> ({formatSize(selectedFile.size)})</p>}
          {uploadMutation.isPending && <Progress percent={uploadProgress} status="active" strokeColor="#F2765E" />}
          {uploadError && <ErrorAlert message={uploadError} />}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={uploadMutation.isPending} onClick={() => setUploadOpen(false)}>Cancel</Button><Button type="submit" disabled={!selectedFile || Boolean(uploadError)} isLoading={uploadMutation.isPending} loadingText="Uploading...">Upload CV</Button></div>
        </form>
      </Modal>

      <ManualCvModal open={manualOpen} onClose={() => setManualOpen(false)} onCreated={refreshWorkspace} />
      <TailoredCvGenerateModal open={tailoredGenerateOpen} onClose={() => setTailoredGenerateOpen(false)} />
      {previewCv && <CvPreviewModal cv={previewCv} open onClose={() => setPreviewCv(null)} />}
      <Modal title="Permanently delete CV?" open={Boolean(deleteTarget)} onCancel={() => { if (!deleteMutation.isPending) setDeleteTarget(null); }} okText="Permanently delete" okButtonProps={{ danger: true, loading: deleteMutation.isPending }} cancelButtonProps={{ disabled: deleteMutation.isPending }} onOk={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget); }}>
        <p className="text-sm leading-6 text-slate-600">{deleteTarget?.tailored ? <>This permanently deletes the tailored CV <strong>{deleteTarget.title}</strong>. Your original CV, saved job, analysis results, and cover letters will remain.</> : <>This permanently deletes <strong>{deleteTarget?.title}</strong> and cannot be undone. Its saved job applications, analysis results, tailored CVs, and cover letters will also be deleted.</>}</p>
        {deleteMutation.isError && <div className="mt-4"><ErrorAlert message={getApiErrorMessage(deleteMutation.error, 'Deletion did not complete. The lists have been refreshed; check the CV status before retrying.')} /></div>}
      </Modal>
    </div>
  );
}

function ManualCvModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => Promise<void> }) {
  const form = useForm<ManualCvFormValues>({ resolver: zodResolver(manualCvSchema), defaultValues: { title: '', content: '' } });
  const content = useWatch({ control: form.control, name: 'content' }) ?? '';
  const mutation = useMutation({
    mutationFn: async (values: ManualCvFormValues) => {
      const response = await createManualCv(values);
      return responseData(response);
    },
    onSuccess: async () => {
      form.reset({ title: '', content: '' });
      onClose();
      await onCreated();
    },
  });
  return (
    <Modal title="Create a text CV" open={open} onCancel={() => { if (!mutation.isPending) onClose(); }} footer={null} destroyOnHidden>
      <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate className="space-y-4 pt-2">
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">CV title</span><input {...form.register('title')} maxLength={200} placeholder="For example, Product Designer CV" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />{form.formState.errors.title?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.title.message}</span>}</label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-charcoal">CV content</span><textarea {...form.register('content')} rows={12} maxLength={50000} placeholder="Paste your resume text here" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" /><span className="mt-1 block text-right text-xs text-slate-500">{content.length}/50,000</span>{form.formState.errors.content?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.content.message}</span>}</label>
        {mutation.isError && <ErrorAlert message={getApiErrorMessage(mutation.error, 'The CV could not be created. Please try again.')} />}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button><Button type="submit" isLoading={mutation.isPending} loadingText="Creating...">Create CV</Button></div>
      </form>
    </Modal>
  );
}
