'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownToLine, ArrowLeft, BriefcaseBusiness, Pencil, Save, X } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { AppDialog } from '@/components/common/AppDialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { TiptapDocumentEditor, plainTextToTiptapDocument } from '@/components/documents/TiptapDocumentEditor';
import { getApiErrorMessage } from '@/lib/api';
import { downloadCoverLetter, getCoverLetterById, updateCoverLetter } from '@/lib/coverLetterApi';
import type { ApiResponse, CoverLetter } from '@/lib/types';
import { coverLetterContentSchema } from '@/lib/validations/document.schema';

type EditableCoverLetter = CoverLetter & { content: string };
type CoverLetterForm = { content: string };

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function documentToPlainText(document: ReturnType<typeof plainTextToTiptapDocument>) {
  return document.content.map((block) => {
    if (block.type !== 'paragraph' && block.type !== 'heading') return '';
    return (block.content ?? []).map((node) => node.text).join('');
  }).join('\n');
}

function getExportFilename(contentDisposition: unknown, jobTitle: string | undefined, format: 'pdf' | 'docx') {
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
  const safeTitle = (jobTitle || 'cover-letter')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'cover-letter';
  return `${safeTitle}-cover-letter.${format}`;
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

export function CoverLetterDetailClient({ id }: { id: string }) {
  const coverLetterQuery = useQuery({
    queryKey: ['cover-letters', 'detail', id],
    queryFn: async () => responseData(await getCoverLetterById(id)).coverLetter,
    enabled: Boolean(id),
  });

  if (coverLetterQuery.isLoading) return <LoadingSpinner label="Loading your cover letter..." className="min-h-[55vh]" />;
  if (coverLetterQuery.isError || !coverLetterQuery.data) {
    return <section className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-semibold text-charcoal">Cover letter could not load</h1><ErrorAlert message={getApiErrorMessage(coverLetterQuery.error, 'Check your connection and try again.')} /><Button variant="outline" onClick={() => void coverLetterQuery.refetch()}>Try again</Button></section>;
  }
  return <CoverLetterDocument key={coverLetterQuery.data.id} coverLetter={coverLetterQuery.data} />;
}

function CoverLetterDocument({ coverLetter }: { coverLetter: EditableCoverLetter }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [pendingExit, setPendingExit] = useState<'discard' | 'leave' | null>(null);
  const form = useForm<CoverLetterForm>({ resolver: zodResolver(coverLetterContentSchema), defaultValues: { content: coverLetter.content } });
  const content = useWatch({ control: form.control, name: 'content' }) ?? '';
  const dirty = form.formState.isDirty;

  const updateMutation = useMutation({
    mutationFn: async (values: CoverLetterForm) => responseData(await updateCoverLetter(coverLetter.id, values.content)).coverLetter,
    onSuccess: async (saved) => {
      form.reset({ content: saved.content });
      setEditing(false);
      queryClient.setQueryData(['cover-letters', 'detail', coverLetter.id], (current: EditableCoverLetter | undefined) => current ? { ...current, ...saved } : saved);
      await queryClient.invalidateQueries({ queryKey: ['cover-letters'] });
    },
  });
  const exportMutation = useMutation({
    mutationFn: async (format: 'pdf' | 'docx') => ({
      format,
      response: await downloadCoverLetter(coverLetter.id, format),
    }),
    onSuccess: ({ format, response }) => {
      downloadBlob(response.data, getExportFilename(
        response.headers['content-disposition'],
        coverLetter.job?.jobTitle,
        format,
      ));
    },
  });
  const exportFormat = exportMutation.variables;
  useEffect(() => {
    if (!dirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [dirty]);

  function leaveEditor() {
    if (!dirty) {
      setEditing(false);
      return;
    }
    setPendingExit('discard');
  }

  function goBack() {
    if (!dirty) {
      router.push('/cover-letters');
      return;
    }
    setPendingExit('leave');
  }

  function confirmExit() {
    if (pendingExit === 'discard') {
      form.reset({ content: coverLetter.content });
      updateMutation.reset();
      setEditing(false);
    } else if (pendingExit === 'leave') {
      router.push('/cover-letters');
    }
    setPendingExit(null);
  }

  const title = coverLetter.job?.jobTitle ? `Cover letter for ${coverLetter.job.jobTitle}` : 'Cover letter';
  const document = plainTextToTiptapDocument(content);
  const handleDocumentChange = (nextDocument: ReturnType<typeof plainTextToTiptapDocument>) => {
    form.setValue('content', documentToPlainText(nextDocument), { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <button type="button" onClick={goBack} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-navy hover:bg-[#edf2f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"><ArrowLeft className="h-4 w-4" /> Cover Letters</button>
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start sm:justify-between sm:p-7">
        <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Saved document</p><h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">{title}</h1><p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600"><BriefcaseBusiness aria-hidden="true" className="h-4 w-4 text-navy" />{coverLetter.job?.company || 'Company not provided'}</p></div>
        <div className="flex flex-wrap gap-2">
          {editing ? <>
            <Button type="button" variant="outline" disabled={updateMutation.isPending} onClick={leaveEditor}><X className="h-4 w-4" /> Cancel</Button>
            <Button type="submit" form="cover-letter-form" disabled={updateMutation.isPending || !dirty} isLoading={updateMutation.isPending} loadingText="Saving..."><Save className="h-4 w-4" /> Save</Button>
          </> : <>
            <Button type="button" variant="outline" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Edit</Button>
            <Button type="button" variant="outline" disabled={exportMutation.isPending} isLoading={exportMutation.isPending && exportFormat === 'pdf'} onClick={() => exportMutation.mutate('pdf')}><ArrowDownToLine className="h-4 w-4" /> Download PDF</Button>
            <Button type="button" variant="outline" disabled={exportMutation.isPending} isLoading={exportMutation.isPending && exportFormat === 'docx'} onClick={() => exportMutation.mutate('docx')}><ArrowDownToLine className="h-4 w-4" /> Download DOCX</Button>
            <Button type="button" variant="ghost" onClick={() => router.push('/cover-letters')}><ArrowLeft className="h-4 w-4" /> Back to list</Button>
          </>}
        </div>
      </header>

      {updateMutation.isError && editing && <ErrorAlert message={getApiErrorMessage(updateMutation.error, 'Your changes could not be saved. Please retry.')} />}
      {exportMutation.isError && <ErrorAlert message={getApiErrorMessage(exportMutation.error, `The ${exportFormat?.toUpperCase() || ''} download could not be created. Please retry.`)} />}
      <AppDialog open={pendingExit !== null} title={pendingExit === 'discard' ? 'Discard your unsaved changes?' : 'Leave this letter?'} onClose={() => setPendingExit(null)}>
        <p className="text-sm leading-6 text-slate-600">{pendingExit === 'discard' ? 'Your recent edits will be lost. The last saved version will stay in your account.' : 'Your recent edits will be lost. The last saved version will stay in your account.'}</p>
        <div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setPendingExit(null)}>Keep editing</Button><Button className="bg-rose-700 hover:bg-rose-800" onClick={confirmExit}>{pendingExit === 'discard' ? 'Discard changes' : 'Leave page'}</Button></div>
      </AppDialog>
      {editing ? (
        <form id="cover-letter-form" onSubmit={form.handleSubmit((values) => updateMutation.mutate(values))} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6"><TiptapDocumentEditor key={`${coverLetter.id}-edit`} initialDocument={document} mode="plain-text" placeholder="Write your cover letter..." onChange={handleDocumentChange} /></div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><p className={dirty ? 'font-medium text-amber-800' : 'text-slate-500'} role="status">{dirty ? 'Unsaved changes' : 'All changes saved'}</p><p className={content.length > 10000 ? 'text-rose-700' : 'text-slate-500'}>{content.length}/10,000 characters</p></div>
          {form.formState.errors.content?.message && <ErrorAlert message={form.formState.errors.content.message} />}
        </form>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-slate-100 p-3 sm:p-7">
          <div className="mx-auto min-h-[60vh] max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-12">
            <div className="mb-8 border-b border-slate-100 pb-5"><h2 className="text-xl font-semibold text-charcoal">{title}</h2><p className="mt-2 text-sm text-slate-500">{coverLetter.job?.company || ''}</p></div>
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-charcoal">{coverLetter.content}</p>
          </div>
          <p className="mx-auto mt-3 max-w-3xl text-xs text-slate-500">This preview reflects the saved plain-text letter. Download a PDF or DOCX copy using the actions above.</p>
        </section>
      )}

    </div>
  );
}
