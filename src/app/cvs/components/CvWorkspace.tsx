'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Modal } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, BriefcaseBusiness, FileText, Plus, RotateCcw, Trash2, Upload, WandSparkles } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { archiveCv, deleteCv, deleteTailoredCv, listArchivedCvs, listCvs, listTailoredCvs, restoreCv } from '@/lib/cvApi';
import { listJobs } from '@/lib/jobApi';
import type { ApiResponse, CvVersion, TailoredCv } from '@/lib/types';
import { CvPreviewModal } from './CvPreviewModal';
import { CvDownloadButton } from './CvDownloadButton';
import { TailoredCvGenerateModal } from './TailoredCvGenerateModal';
import { CvUploadDialog } from './CvUploadDialog';
import { ManualCvModal } from './ManualCvModal';

type WorkspaceTab = 'active' | 'archived' | 'tailored';
type DeleteTarget = { id: string; title: string; tailored: boolean };

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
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
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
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
          <Button type="button" onClick={() => { setUploadSuccess(null); setUploadOpen(true); }}><Upload aria-hidden="true" className="h-4 w-4" /> Upload a CV</Button>
        </div>
      </header>

      {uploadSuccess && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">{uploadSuccess}</p>}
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
            description={tab === 'active' ? 'Upload a PDF or DOCX, or create a text CV to get your career workspace ready.' : tab === 'archived' ? 'Archived CVs stay here until you restore or permanently delete them.' : 'CV versions tailored to a specific job will appear here.'}
          />
          {tab === 'active' && <div className="flex flex-wrap justify-center gap-2 pb-8"><Button variant="outline" onClick={() => setManualOpen(true)}><Plus className="h-4 w-4" /> Create manually</Button><Button onClick={() => { setUploadSuccess(null); setUploadOpen(true); }}><Upload className="h-4 w-4" /> Upload CV</Button></div>}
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

      {tab === 'active' && activeQuery.isError && <div role="alert"><ErrorAlert message="Your active CVs could not load. Please try again." /></div>}
      <CvUploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={(cv) => setUploadSuccess(`${cv.title} is uploaded and ready to use.`)}
      />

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
