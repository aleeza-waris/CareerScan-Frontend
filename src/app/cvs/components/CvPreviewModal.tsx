'use client';

import { Modal } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getApiErrorMessage } from '@/lib/api';
import { getDocxPreview, streamCv } from '@/lib/cvApi';
import type { ApiResponse, CvPreviewHtml, CvVersion } from '@/lib/types';

type PreviewData = { kind: 'docx'; html: string } | { kind: 'pdf'; blob: Blob };

function getPreviewData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The preview response was empty.');
  return response.data.data;
}

export function CvPreviewModal({ cv, open, onClose }: { cv: CvVersion; open: boolean; onClose: () => void }) {
  const pdfObjectUrlRef = useRef<string | null>(null);
  const previewQuery = useQuery<PreviewData>({
    queryKey: ['cvs', 'preview', cv.id],
    queryFn: async () => {
      if (cv.format === 'docx') {
        const result = getPreviewData<CvPreviewHtml>(await getDocxPreview(cv.id));
        return { kind: 'docx', html: result.html };
      }
      const response = await streamCv(cv.id);
      return { kind: 'pdf', blob: response.data };
    },
    enabled: open,
    staleTime: 0,
    refetchOnMount: true,
  });

  const pdfBlob = previewQuery.data?.kind === 'pdf' ? previewQuery.data.blob : null;
  const attachPdfPreview = useCallback((frame: HTMLIFrameElement | null) => {
    if (pdfObjectUrlRef.current) URL.revokeObjectURL(pdfObjectUrlRef.current);
    pdfObjectUrlRef.current = null;
    if (!frame || !pdfBlob) return;

    const objectUrl = URL.createObjectURL(pdfBlob);
    pdfObjectUrlRef.current = objectUrl;
    frame.src = objectUrl;
  }, [pdfBlob]);

  return (
    <Modal title={`Preview: ${cv.title}`} open={open} onCancel={onClose} footer={null} width={920} destroyOnHidden>
      <div className="min-h-[60vh] rounded-xl bg-slate-100 p-2 sm:p-4">
        {previewQuery.isLoading ? <LoadingSpinner className="min-h-[55vh]" /> : previewQuery.isError ? (
          <div className="space-y-3 p-3"><ErrorAlert message={getApiErrorMessage(previewQuery.error, 'The authenticated preview could not be loaded. The file may be unavailable; retry to request a fresh preview.')} /><button type="button" onClick={() => void previewQuery.refetch()} className="text-sm font-semibold text-navy underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">Retry preview</button></div>
        ) : previewQuery.data?.kind === 'pdf' ? (
          <div className="space-y-2"><iframe ref={attachPdfPreview} title={`${cv.title} PDF preview`} className="h-[65vh] w-full rounded-lg bg-white" /><p className="text-right text-xs text-slate-500"><button type="button" onClick={() => void previewQuery.refetch()} className="font-semibold text-navy underline">Reload preview</button></p></div>
        ) : previewQuery.data?.kind === 'docx' ? (
          <article className="mx-auto min-h-[55vh] max-w-3xl rounded-lg bg-white p-5 text-sm leading-7 text-charcoal shadow-sm sm:p-10" dangerouslySetInnerHTML={{ __html: previewQuery.data.html }} />
        ) : null}
      </div>
      <p className="mt-3 text-xs text-slate-500">Preview content is requested through your authenticated session. Download remains available as a separate action on the CV card.</p>
    </Modal>
  );
}
