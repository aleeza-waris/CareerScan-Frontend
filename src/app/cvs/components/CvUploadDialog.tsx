'use client';

import { useState } from 'react';
import { Modal, Progress, Upload, type UploadProps } from 'antd';
import axios from 'axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { getApiErrorMessage } from '@/lib/api';
import { uploadCv } from '@/lib/cvApi';
import type { ApiResponse, CvVersion } from '@/lib/types';

type UploadedCv = Pick<CvVersion, 'id' | 'title' | 'filename' | 'format' | 'fileSize' | 'createdAt'>;

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

function getUploadErrorMessage(error: unknown) {
  const providerMessage = axios.isAxiosError<ApiResponse<unknown>>(error) &&
    error.response?.data &&
    !error.response.data.success
    ? error.response.data.error
    : error instanceof Error
      ? error.message
      : '';
  const message = (providerMessage || getApiErrorMessage(error, '')).toLowerCase();

  if (message.includes('10 mb') || message.includes('file size') || message.includes('too large')) {
    return 'Your file is larger than 10 MB. Choose a smaller file and try again.';
  }
  if (message.includes('character limit') || message.includes('50,000')) {
    return 'This CV is too long to process. Choose a shorter document and try again.';
  }
  if (
    message.includes('no extractable text') ||
    message.includes('scanned') ||
    message.includes('ocr') ||
    message.includes('without a text layer') ||
    message.includes('invalid pdf') ||
    message.includes('could not parse')
  ) {
    return "We couldn't read this CV. Upload a text-based PDF or DOCX file and try again.";
  }
  if (
    message.includes('only pdf') ||
    message.includes('pdf or docx') ||
    message.includes('file content does not match') ||
    message.includes('file type') ||
    message.includes('invalid docx') ||
    message.includes('determine file type')
  ) {
    return 'Choose a PDF or DOCX file and try again.';
  }
  return getApiErrorMessage(error, 'We could not upload your CV. Please try again.');
}

export function CvUploadDialog({
  open,
  onClose,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: (cv: UploadedCv) => void;
}) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => responseData(await uploadCv(file, setUploadProgress)),
    onSuccess: async (cv) => {
      onClose();
      setSelectedFile(null);
      setUploadProgress(0);
      setUploadError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cvs'] }),
        queryClient.invalidateQueries({ queryKey: ['jobs'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      onUploaded(cv);
    },
    onError: (error) => setUploadError(getUploadErrorMessage(error)),
  });

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    if (file.size === 0) {
      setSelectedFile(null);
      setUploadError('This file is empty. Choose a PDF or DOCX file with content.');
      return Upload.LIST_IGNORE;
    }

    const extensionIsSupported = /\.(pdf|docx)$/i.test(file.name);
    const mimeIsSupported = !file.type || [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ].includes(file.type);

    if (!extensionIsSupported || !mimeIsSupported) {
      setSelectedFile(null);
      setUploadError('Choose a PDF or DOCX file and try again.');
      return Upload.LIST_IGNORE;
    }

    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null);
      setUploadError('Your file is larger than 10 MB. Choose a smaller file and try again.');
      return Upload.LIST_IGNORE;
    }

    setSelectedFile(file);
    setUploadError(null);
    return false;
  };

  function closeDialog() {
    if (uploadMutation.isPending) return;
    setSelectedFile(null);
    setUploadError(null);
    setUploadProgress(0);
    onClose();
  }

  return (
    <Modal
      title="Upload a CV"
      open={open}
      onCancel={closeDialog}
      footer={null}
      destroyOnHidden
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (selectedFile && !uploadMutation.isPending) {
            setUploadProgress(0);
            setUploadError(null);
            uploadMutation.mutate(selectedFile);
          }
        }}
        className="space-y-4 pt-2"
      >
        <Upload.Dragger
          aria-label="Upload a PDF or DOCX CV"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          beforeUpload={beforeUpload}
          disabled={uploadMutation.isPending}
          maxCount={1}
          multiple={false}
          onRemove={() => {
            setSelectedFile(null);
            setUploadError(null);
            return true;
          }}
        >
          <p className="ant-upload-drag-icon">
            <Inbox aria-hidden="true" className="mx-auto h-8 w-8 text-navy" />
          </p>
          <p className="ant-upload-text text-sm font-semibold text-charcoal">
            Drag a PDF or DOCX here, or click to browse
          </p>
          <p className="ant-upload-hint text-xs text-slate-500">
            Maximum file size: 10 MB. Scanned PDFs without selectable text are not supported.
          </p>
        </Upload.Dragger>
        {selectedFile && (
          <p className="text-sm text-slate-600">
            Selected: <span className="font-medium text-charcoal">{selectedFile.name}</span>
          </p>
        )}
        {uploadMutation.isPending && (
          <Progress percent={uploadProgress} status="active" strokeColor="#F2765E" />
        )}
        {uploadError && <div role="alert"><ErrorAlert message={uploadError} /></div>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={uploadMutation.isPending} onClick={closeDialog}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={!selectedFile}
            isLoading={uploadMutation.isPending}
            loadingText="Uploading..."
          >
            Upload CV
          </Button>
        </div>
      </form>
    </Modal>
  );
}
