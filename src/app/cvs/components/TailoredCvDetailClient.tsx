'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useApp from 'antd/es/app/useApp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownToLine, ArrowLeft, BriefcaseBusiness, FileText, Pencil, Save, X } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { normalizeTiptapDocument, TiptapDocumentEditor } from '@/components/documents/TiptapDocumentEditor';
import { getApiErrorMessage } from '@/lib/api';
import { downloadTailoredCv, getTailoredCv } from '@/lib/cvApi';
import { updateTailoredCv } from '@/lib/tailorApi';
import type { ApiResponse, TailoredCvDetail, TiptapDocument } from '@/lib/types';
import { tailoredCvContentSchema } from '@/lib/validations/document.schema';

type TailoredCvForm = { content: TiptapDocument };

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function isTiptapDocument(value: unknown): value is TiptapDocument {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const document = value as { type?: unknown; content?: unknown };
  return document.type === 'doc' && Array.isArray(document.content);
}

function getExportFilename(contentDisposition: unknown, title: string, format: 'pdf' | 'docx') {
  if (typeof contentDisposition === 'string') {
    const match = contentDisposition.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i);
    if (match?.[1]) {
      try {
        return decodeURIComponent(match[1].replace(/"$/, ''));
      } catch {
        return match[1].replace(/"$/, '');
      }
    }
  }
  return `${title.replace(/\.[^/.]+$/, '')}_tailored.${format}`;
}

function downloadBlob(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function TailoredCvDetailClient({ id }: { id: string }) {
  const tailoredQuery = useQuery({
    queryKey: ['cvs', 'tailored', 'detail', id],
    queryFn: async () => {
      const cv = responseData(await getTailoredCv(id)).cvVersion;
      if (!isTiptapDocument(cv.content)) throw new Error('The saved tailored CV document is not valid.');
      return cv;
    },
    enabled: Boolean(id),
  });
  if (tailoredQuery.isLoading) return <LoadingSpinner label="Loading your tailored CV..." className="min-h-[55vh]" />;
  if (tailoredQuery.isError || !tailoredQuery.data) return <section className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-semibold text-charcoal">Tailored CV could not load</h1><ErrorAlert message={getApiErrorMessage(tailoredQuery.error, 'Check your connection and try again.')} /><Button variant="outline" onClick={() => void tailoredQuery.refetch()}>Try again</Button></section>;
  return <TailoredCvDocument key={tailoredQuery.data.id} cv={tailoredQuery.data} />;
}

function TailoredCvDocument({ cv }: { cv: TailoredCvDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { modal } = useApp();
  const [editing, setEditing] = useState(false);
  const form = useForm<TailoredCvForm>({ resolver: zodResolver(tailoredCvContentSchema), defaultValues: { content: cv.content } });
  const content = useWatch({ control: form.control, name: 'content' }) ?? cv.content;
  const dirty = form.formState.isDirty;

  const saveMutation = useMutation({
    mutationFn: async (values: TailoredCvForm) => responseData(await updateTailoredCv(cv.id, normalizeTiptapDocument(values.content))).cvVersion,
    onSuccess: async (saved) => {
      const savedContent = normalizeTiptapDocument(saved.content);
      form.reset({ content: savedContent });
      setEditing(false);
      queryClient.setQueryData(['cvs', 'tailored', 'detail', cv.id], (current: TailoredCvDetail | undefined) => current ? { ...current, ...saved, content: savedContent } : { ...cv, ...saved, content: savedContent });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cvs', 'tailored', 'detail', cv.id] }),
        queryClient.invalidateQueries({ queryKey: ['cvs', 'tailored'] }),
      ]);
    },
  });
  const exportMutation = useMutation({
    mutationFn: async (format: 'pdf' | 'docx') => ({ format, response: await downloadTailoredCv(cv.id, format) }),
    onSuccess: ({ format, response }) => {
      const filename = getExportFilename(response.headers['content-disposition'], cv.title, format);
      downloadBlob(response.data, filename);
    },
  });

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [dirty]);

  function cancelEditing() {
    if (!dirty) {
      setEditing(false);
      return;
    }
    modal.confirm({
      title: 'Discard unsaved changes?',
      content: 'Your edits will be lost if you leave the editor.',
      okText: 'Discard changes',
      okButtonProps: { danger: true },
      cancelText: 'Keep editing',
      onOk: () => {
        form.reset({ content: cv.content });
        saveMutation.reset();
        setEditing(false);
      },
    });
  }

  function goBack() {
    if (!dirty) {
      router.push('/cvs?view=tailored');
      return;
    }
    modal.confirm({
      title: 'Leave with unsaved changes?',
      content: 'Your edits will be lost if you return to My CVs.',
      okText: 'Leave page',
      okButtonProps: { danger: true },
      cancelText: 'Keep editing',
      onOk: () => router.push('/cvs?view=tailored'),
    });
  }

  const handleDocumentChange = (document: TiptapDocument) => {
    form.setValue('content', document, { shouldDirty: true, shouldValidate: true });
  };
  const exportFormat = exportMutation.variables;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <button type="button" onClick={goBack} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"><ArrowLeft className="h-4 w-4" /> My CVs</button>
      <header className="flex flex-col gap-4 rounded-2xl border border-coral/20 bg-white p-5 sm:flex-row sm:items-start sm:justify-between sm:p-7">
        <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-coral">Tailored CV version</p><h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">{cv.title}</h1>{cv.job && <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600"><BriefcaseBusiness aria-hidden="true" className="h-4 w-4 text-navy" />{cv.job.jobTitle} at {cv.job.company}</p>}<p className="mt-2 text-sm text-slate-500">{dirty ? 'Unsaved changes' : editing ? 'All changes saved' : 'Saved document preview'}</p></div>
        <div className="flex flex-wrap gap-2">
          {editing ? <>
            <Button type="button" variant="outline" disabled={saveMutation.isPending} onClick={cancelEditing}><X className="h-4 w-4" /> Cancel</Button>
            <Button type="submit" form="tailored-cv-form" disabled={saveMutation.isPending || !dirty} isLoading={saveMutation.isPending} loadingText="Saving..."><Save className="h-4 w-4" /> Save</Button>
          </> : <Button type="button" variant="outline" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Edit tailored CV</Button>}
          <Button type="button" variant="outline" disabled={Boolean(exportMutation.isPending)} isLoading={exportMutation.isPending && exportFormat === 'pdf'} onClick={() => exportMutation.mutate('pdf')}><ArrowDownToLine className="h-4 w-4" /> Export PDF</Button>
          <Button type="button" variant="outline" disabled={Boolean(exportMutation.isPending)} isLoading={exportMutation.isPending && exportFormat === 'docx'} onClick={() => exportMutation.mutate('docx')}><ArrowDownToLine className="h-4 w-4" /> Export DOCX</Button>
        </div>
      </header>

      {saveMutation.isError && <ErrorAlert message={getApiErrorMessage(saveMutation.error, 'The tailored CV could not be saved. Please retry.')} />}
      {exportMutation.isError && <ErrorAlert message={getApiErrorMessage(exportMutation.error, `The ${exportFormat?.toUpperCase() || ''} export could not be created. Please retry.`)} />}
      {editing ? (
        <form id="tailored-cv-form" onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))} className="space-y-4">
          <TiptapDocumentEditor key={`${cv.id}-editor`} initialDocument={content} onChange={handleDocumentChange} mode="tailored-cv" placeholder="Edit your tailored CV..." />
          <div className="flex flex-wrap justify-between gap-2 text-xs"><p role="status" className={dirty ? 'font-medium text-amber-800' : 'text-slate-500'}>{dirty ? 'Unsaved changes' : 'All changes saved'}</p><p className="text-slate-500">The saved format supports paragraphs, headings, bold, italic, and lists.</p></div>
          {form.formState.errors.content?.message && <ErrorAlert message={form.formState.errors.content.message} />}
        </form>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-slate-100 p-3 sm:p-7">
          <div className="mx-auto max-w-4xl"><TiptapDocumentEditor key={`${cv.id}-preview`} initialDocument={content} editable={false} mode="tailored-cv" /></div>
          <div className="mx-auto mt-4 flex max-w-4xl flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-slate-600"><FileText aria-hidden="true" className="mr-2 inline h-4 w-4 text-navy" />This saved document is available as PDF or DOCX.</p><div className="flex flex-wrap gap-2"><Link href={`/cvs/${cv.originalCvVersionId}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-navy"><FileText className="h-4 w-4" /> Source CV</Link>{cv.jobApplicationId && <Link href={`/jobs/${cv.jobApplicationId}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-navy"><BriefcaseBusiness className="h-4 w-4" /> Related job</Link>}</div></div>
        </section>
      )}
    </div>
  );
}
