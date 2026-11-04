'use client';

import { useEffect } from 'react';
import { Modal } from 'antd';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { getApiErrorMessage } from '@/lib/api';
import { createManualCv } from '@/lib/cvApi';
import type { ApiResponse, CvVersion } from '@/lib/types';
import { manualCvSchema, type ManualCvFormValues } from '@/lib/validations/cv.schema';

function responseData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) throw new Error(response.data.error);
  if (!response.data.data) throw new Error('The server returned an empty response.');
  return response.data.data;
}

export function ManualCvModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (cv: CvVersion) => Promise<void>;
}) {
  const form = useForm<ManualCvFormValues>({
    resolver: zodResolver(manualCvSchema),
    defaultValues: { title: '', content: '' },
  });
  const content = useWatch({ control: form.control, name: 'content' }) ?? '';
  const resetForm = form.reset;
  const mutation = useMutation({
    mutationFn: async (values: ManualCvFormValues) => responseData(await createManualCv(values)),
    onSuccess: async (cv) => {
      resetForm({ title: '', content: '' });
      onClose();
      await onCreated(cv);
    },
  });
  const resetMutation = mutation.reset;

  useEffect(() => {
    if (open) resetMutation();
  }, [open, resetMutation]);

  return (
    <Modal
      title="Create a text CV"
      open={open}
      onCancel={() => {
        if (!mutation.isPending) onClose();
      }}
      footer={null}
      destroyOnHidden
    >
      <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate className="space-y-4 pt-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-charcoal">CV title</span>
          <input
            {...form.register('title')}
            maxLength={200}
            placeholder="For example, Product Designer CV"
            className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
          />
          {form.formState.errors.title?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.title.message}</span>}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-charcoal">CV content</span>
          <textarea
            {...form.register('content')}
            rows={12}
            maxLength={50000}
            placeholder="Paste your resume text here"
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
          />
          <span className="mt-1 block text-right text-xs text-slate-500">{content.length}/50,000</span>
          {form.formState.errors.content?.message && <span className="mt-1 block text-xs text-rose-700">{form.formState.errors.content.message}</span>}
        </label>
        {mutation.isError && <div role="alert"><ErrorAlert message={getApiErrorMessage(mutation.error, 'The CV could not be created. Please try again.')} /></div>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" isLoading={mutation.isPending} loadingText="Creating...">Create CV</Button>
        </div>
      </form>
    </Modal>
  );
}
