'use client';

import { useMutation } from '@tanstack/react-query';
import { ArrowDownToLine } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { getApiErrorMessage } from '@/lib/api';
import { streamCv } from '@/lib/cvApi';
import type { CvVersion } from '@/lib/types';

export function CvDownloadButton({
  cv,
  variant = 'outline',
  className,
}: {
  cv: CvVersion;
  variant?: 'primary' | 'outline' | 'ghost';
  className?: string;
}) {
  const downloadMutation = useMutation({
    mutationFn: async () => (await streamCv(cv.id)).data,
    onSuccess: (blob) => {
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = cv.filename;
      link.style.display = 'none';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    },
  });

  return <>
    <Button
      type="button"
      variant={variant}
      onClick={() => downloadMutation.mutate()}
      disabled={downloadMutation.isPending}
      isLoading={downloadMutation.isPending}
      loadingText="Preparing..."
      className={className}
    >
      <ArrowDownToLine aria-hidden="true" className="h-4 w-4" /> Download
    </Button>
    {downloadMutation.isError && <div className="basis-full">
      <ErrorAlert message={getApiErrorMessage(downloadMutation.error, 'The original CV could not be downloaded. Please retry.')} />
    </div>}
  </>;
}
