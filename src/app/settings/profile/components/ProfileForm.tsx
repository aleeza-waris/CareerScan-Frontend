'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { setUser } from '@/lib/auth';
import { getApiErrorMessage } from '@/lib/api';
import { updateProfile } from '@/lib/authApi';
import type { User } from '@/lib/types';
import { createProfileSchema, type ProfileFormValues } from '@/lib/validations/profile.schema';
import { EducationSection } from './EducationSection';
import { ExperienceSection } from './ExperienceSection';
import { SkillsSection } from './SkillsSection';

export function ProfileForm({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const markerKey = `${useId()}-newProfileEntry`;
  const markerToken = useMemo(() => Symbol('new-profile-entry'), []);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const schema = useMemo(() => createProfileSchema(markerKey, markerToken), [markerKey, markerToken]);
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user.name ?? '',
      skills: user.profile?.skills ?? [],
      education: user.profile?.education ?? [],
      experience: user.profile?.experience ?? [],
    },
    mode: 'onSubmit',
  });
  const formIsDirty = form.formState.isDirty;
  const getFormValues = form.getValues;
  const resetForm = form.reset;

  useEffect(() => {
    if (formIsDirty) return;

    const preserveNewEntryMarkers = (savedEntries: unknown[], currentEntries: unknown[]) =>
      savedEntries.map((entry, index) => {
        const currentEntry = currentEntries[index];
        if (
          entry === null || typeof entry !== 'object' || Array.isArray(entry) ||
          currentEntry === null || typeof currentEntry !== 'object' || Array.isArray(currentEntry) ||
          Reflect.get(currentEntry, markerKey) !== markerToken
        ) {
          return entry;
        }

        return { ...entry, [markerKey]: markerToken };
      });

    const currentValues = getFormValues();
    resetForm({
      name: user.name ?? '',
      skills: user.profile?.skills ?? [],
      education: preserveNewEntryMarkers(user.profile?.education ?? [], currentValues.education),
      experience: preserveNewEntryMarkers(user.profile?.experience ?? [], currentValues.experience),
    });
  }, [formIsDirty, getFormValues, markerKey, markerToken, resetForm, user]);

  const saveProfile = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      const toApiEntry = (entry: unknown) => {
        if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return entry;
        if (Reflect.get(entry, markerKey) !== markerToken) return entry;
        return Object.fromEntries(Object.entries(entry).filter(([key]) => key !== markerKey));
      };
      const response = await updateProfile({
        ...values,
        education: values.education.map(toApiEntry),
        experience: values.experience.map(toApiEntry),
      });
      if (!response.data.success || !response.data.data) {
        throw new Error(
          response.data.success
            ? 'The server returned an empty profile.'
            : response.data.error,
        );
      }
      return response.data.data;
    },
    onSuccess: async (updatedUser, submittedValues) => {
      setUser(updatedUser);
      queryClient.setQueryData(['auth', 'me'], updatedUser);
      form.reset(submittedValues);
      setSuccessMessage('Your profile changes have been saved.');
      await queryClient.invalidateQueries({
        queryKey: ['auth', 'me'],
        exact: true,
      });
    },
  });

  const submit = form.handleSubmit((values) => {
    setSuccessMessage(null);
    saveProfile.mutate(values);
  });

  return (
    <FormProvider {...form}>
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="rounded-2xl border border-slate-200 bg-white px-5 py-6 sm:px-7">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
            Account settings
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            Profile &amp; professional information
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Keep your details up to date for your career workspace. A completed
            profile is optional when you run your first CV analysis.
          </p>
        </header>

        {saveProfile.isError && (
          <div role="alert">
            <ErrorAlert
              message={getApiErrorMessage(
                saveProfile.error,
                'Your changes could not be saved. Your current details are still available; try again.',
              )}
            />
          </div>
        )}

        {successMessage && !form.formState.isDirty && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            {successMessage}
          </p>
        )}

        <form onSubmit={submit} noValidate>
          <fieldset disabled={saveProfile.isPending} className="space-y-5 border-0 p-0">
          <section
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.02] sm:p-6"
            aria-labelledby="personal-info-heading"
          >
            <div className="mb-5">
              <h2 id="personal-info-heading" className="text-lg font-semibold text-charcoal">
                Personal information
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your account email is shown for reference and cannot be changed here.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-charcoal">Full name</span>
                <input
                  {...form.register('name')}
                  autoComplete="name"
                  aria-invalid={Boolean(form.formState.errors.name)}
                  aria-describedby={form.formState.errors.name ? 'profile-name-error' : undefined}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-charcoal outline-none transition focus:border-coral focus:ring-2 focus:ring-coral/20"
                />
                {form.formState.errors.name?.message && (
                  <span id="profile-name-error" className="mt-1 block text-xs text-rose-700">
                    {form.formState.errors.name.message}
                  </span>
                )}
              </label>
              <div>
                <span className="mb-1.5 block text-sm font-medium text-charcoal">Email address</span>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">
                  {user.email}
                </div>
              </div>
            </div>
          </section>

          <SkillsSection />
          <EducationSection markerKey={markerKey} markerToken={markerToken} />
          <ExperienceSection markerKey={markerKey} markerToken={markerToken} />

          <div className="sticky bottom-3 flex justify-end rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg shadow-slate-900/10 backdrop-blur">
            <Button
              type="submit"
              variant="primary"
              isLoading={saveProfile.isPending}
              disabled={saveProfile.isPending}
              className="min-h-11 px-5"
            >
              <Save aria-hidden="true" className="h-4 w-4" />
              Save changes
            </Button>
          </div>
          </fieldset>
        </form>
      </div>
    </FormProvider>
  );
}
