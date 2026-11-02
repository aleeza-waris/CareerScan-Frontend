'use client';

import { useId, useState } from 'react';
import { useFormContext, useWatch, type FieldPath } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { ProfileFormValues } from '@/lib/validations/profile.schema';

type EntryKind = 'education' | 'experience';
type EntryField = { key: string; label: string; type: 'text' | 'date' | 'textarea'; placeholder?: string };

const educationFields: EntryField[] = [
  { key: 'institution', label: 'Institution', type: 'text', placeholder: 'University or institution name' },
  { key: 'degree', label: 'Degree / qualification', type: 'text', placeholder: 'Bachelor of Science' },
  { key: 'fieldOfStudy', label: 'Field of study', type: 'text', placeholder: 'Computer Science' },
  { key: 'startDate', label: 'Start date', type: 'date' },
  { key: 'endDate', label: 'End date', type: 'date' },
  { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Relevant coursework, achievements, etc.' },
];

const experienceFields: EntryField[] = [
  { key: 'company', label: 'Company', type: 'text', placeholder: 'Company name' },
  { key: 'jobTitle', label: 'Job title', type: 'text', placeholder: 'Role or position' },
  { key: 'employmentType', label: 'Employment type', type: 'text', placeholder: 'Internship, full-time, part-time' },
  { key: 'location', label: 'Location', type: 'text', placeholder: 'City or remote' },
  { key: 'startDate', label: 'Start date', type: 'date' },
  { key: 'endDate', label: 'End date', type: 'date' },
  { key: 'description', label: 'Responsibilities and achievements', type: 'textarea', placeholder: 'Describe your work and accomplishments.' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function labelFor(key: string) {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^./, (first) => first.toUpperCase());
}

function displayNested(value: unknown) {
  if (Array.isArray(value)) return `${value.length} nested ${value.length === 1 ? 'item' : 'items'} (preserved)`;
  return 'Nested details (preserved)';
}

function keepScalarType(original: unknown, value: string): unknown {
  if (typeof original === 'number' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  if (typeof original === 'boolean') return value.toLowerCase() === 'true';
  return value;
}

function createEntry(kind: EntryKind, markerKey: string, markerToken: symbol): Record<string, unknown> {
  const fields = kind === 'education' ? educationFields : experienceFields;
  return {
    ...Object.fromEntries(fields.map(({ key }) => [key, ''])),
    [kind === 'education' ? 'currentlyStudying' : 'currentlyWorking']: false,
    [markerKey]: markerToken,
  };
}

export function ProfileEntrySection({
  kind,
  title,
  description,
  markerKey,
  markerToken,
}: {
  kind: EntryKind;
  title: string;
  description: string;
  markerKey: string;
  markerToken: symbol;
}) {
  const { control, setValue } = useFormContext<ProfileFormValues>();
  const entries = useWatch({ control, name: kind }) ?? [];

  function changeEntries(nextEntries: unknown[]) {
    setValue(kind, nextEntries, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.02] sm:p-6" aria-labelledby={`${kind}-heading`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`${kind}-heading`} className="text-lg font-semibold text-charcoal">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-5 text-slate-500">{description}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => changeEntries([...entries, createEntry(kind, markerKey, markerToken)])} className="min-h-10 border-slate-300 px-3 text-navy hover:bg-slate-50">
          <Plus aria-hidden="true" className="h-4 w-4" /> Add entry
        </Button>
      </div>
      {entries.length ? (
        <div className="space-y-3">
          {entries.map((entry, index) => (
            <ProfileEntryCard
              key={`${kind}-${index}`}
              kind={kind}
              title={`${title} ${index + 1}`}
              entry={entry}
              index={index}
              markerKey={markerKey}
              onChange={(updated) => changeEntries(entries.map((item, itemIndex) => itemIndex === index ? updated : item))}
              onRemove={() => changeEntries(entries.filter((_, itemIndex) => itemIndex !== index))}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center">
          <p className="text-sm font-medium text-charcoal">No {title.toLowerCase()} entries yet</p>
          <p className="mt-1 text-sm text-slate-500">Add an entry to include it in your profile.</p>
        </div>
      )}
    </section>
  );
}

function ProfileEntryCard({
  kind,
  title,
  entry,
  index,
  markerKey,
  onChange,
  onRemove,
}: {
  kind: EntryKind;
  title: string;
  entry: unknown;
  index: number;
  markerKey: string;
  onChange: (entry: unknown) => void;
  onRemove: () => void;
}) {
  const [fieldName, setFieldName] = useState('');
  const [fieldValue, setFieldValue] = useState('');
  const [customFieldError, setCustomFieldError] = useState<string | null>(null);
  const { getFieldState } = useFormContext<ProfileFormValues>();
  const fields = kind === 'education' ? educationFields : experienceFields;
  const currentKey = kind === 'education' ? 'currentlyStudying' : 'currentlyWorking';
  const currentLabel = kind === 'education' ? 'I am currently studying here' : 'I currently work here';
  const record = isRecord(entry) ? entry : null;
  const isStructured = Boolean(record && fields.some(({ key }) => Object.hasOwn(record, key)));
  const knownKeys = new Set([...fields.map(({ key }) => key), currentKey, markerKey]);
  const additional = record ? Object.entries(record).filter(([key]) => !knownKeys.has(key)) : [];

  function updateRecord(key: string, value: unknown) {
    onChange({ ...(record ?? {}), [key]: value });
  }

  function fieldError(key: string) {
    const path = `${kind}.${index}.${key}` as FieldPath<ProfileFormValues>;
    const error = getFieldState(path).error?.message;
    return typeof error === 'string' ? error : undefined;
  }

  function addCustomField() {
    const key = fieldName.trim();
    if (!key) {
      setCustomFieldError('Enter a name for this field.');
      return;
    }
    if (key === markerKey) {
      setCustomFieldError('That field name is reserved by the form.');
      return;
    }
    if (record && Object.hasOwn(record, key)) {
      setCustomFieldError('That field already exists in this entry.');
      return;
    }
    const existingFields = record ?? { legacyValue: entry };
    const preservedValueKey = key === 'legacyValue' ? 'legacyValueOriginal' : 'legacyValue';
    onChange({ ...existingFields, [key]: fieldValue, ...(!record ? { [preservedValueKey]: entry } : {}) });
    setFieldName('');
    setFieldValue('');
    setCustomFieldError(null);
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-semibold text-charcoal">{title}</h3>
        <button type="button" onClick={onRemove} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
          <Trash2 aria-hidden="true" className="h-4 w-4" /> Remove entry
        </button>
      </div>

      {isStructured && record ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const value = record[field.key];
            const error = fieldError(field.key);
            const inputId = `${kind}-${index}-${field.key}`;
            const nested = value !== null && typeof value === 'object';
            const inputType = field.type === 'date' && typeof value === 'string' && value !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(value)
              ? 'text'
              : field.type === 'textarea' ? 'text' : field.type;
            return (
              <div key={field.key} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-charcoal">{field.label}</label>
                {nested ? (
                  <div id={inputId} className="min-h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">{displayNested(value)}</div>
                ) : field.type === 'textarea' ? (
                  <textarea id={inputId} value={typeof value === 'string' ? value : value == null ? '' : String(value)} onChange={(event) => updateRecord(field.key, event.target.value)} rows={3} placeholder={field.placeholder} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
                ) : (
                  <input id={inputId} type={inputType} value={typeof value === 'string' || typeof value === 'number' ? String(value) : ''} onChange={(event) => updateRecord(field.key, event.target.value)} placeholder={field.placeholder} aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-error` : undefined} className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
                )}
                {error && <p id={`${inputId}-error`} className="mt-1 text-xs text-rose-700">{error}</p>}
              </div>
            );
          })}
        </div>
      ) : record ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(record).map(([key, value]) => (
            <CustomValueField key={key} fieldKey={key} value={value} onChange={(next) => updateRecord(key, next)} onRemove={() => { const next = { ...record }; delete next[key]; onChange(next); }} />
          ))}
        </div>
      ) : (
        <CustomValueField fieldKey="Value" value={entry} onChange={(next) => onChange(next)} />
      )}

      {isStructured && record && (
        <>
          <label className="mt-4 flex items-center gap-2 text-sm text-charcoal">
            <input
              type="checkbox"
              checked={record[currentKey] === true}
              onChange={(event) => updateRecord(currentKey, event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#F2765E] focus:ring-coral"
            />
            {currentLabel}
          </label>
          <p className="mt-1 text-xs text-slate-500">Changing this status keeps any end date already in your profile.</p>
          {additional.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <h4 className="mb-1 text-sm font-semibold text-charcoal">Additional existing information</h4>
              <p className="mb-3 text-xs text-slate-500">Fields not covered by the editor remain part of this entry unless you remove them.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {additional.map(([key, value]) => <CustomValueField key={key} fieldKey={key} value={value} onChange={(next) => updateRecord(key, next)} onRemove={() => { const next = { ...record }; delete next[key]; onChange(next); }} />)}
              </div>
            </div>
          )}
        </>
      )}

      <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_1.2fr_auto]">
        <label className="sr-only" htmlFor={`${kind}-${index}-custom-name`}>Additional field name</label>
        <input id={`${kind}-${index}-custom-name`} value={fieldName} onChange={(event) => { setFieldName(event.target.value); setCustomFieldError(null); }} placeholder="Additional field name" className="min-h-10 min-w-0 rounded-lg border border-slate-300 px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
        <label className="sr-only" htmlFor={`${kind}-${index}-custom-value`}>Additional field value</label>
        <input id={`${kind}-${index}-custom-value`} value={fieldValue} onChange={(event) => setFieldValue(event.target.value)} placeholder="Value" className="min-h-10 min-w-0 rounded-lg border border-slate-300 px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
        <Button type="button" variant="ghost" disabled={!fieldName.trim()} onClick={addCustomField} className="min-h-10 justify-center px-3 text-navy hover:bg-[#edf2f8]">
          <Plus aria-hidden="true" className="h-4 w-4" /> Add field
        </Button>
        {customFieldError && <p role="alert" className="text-xs text-rose-700 sm:col-span-3">{customFieldError}</p>}
      </div>
    </article>
  );
}

function CustomValueField({
  fieldKey,
  value,
  onChange,
  onRemove,
}: {
  fieldKey: string;
  value: unknown;
  onChange: (value: unknown) => void;
  onRemove?: () => void;
}) {
  const idPrefix = useId();
  const id = `${idPrefix}-profile-custom-${fieldKey.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const nested = value !== null && typeof value === 'object';
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">{labelFor(fieldKey)}</label>
      {nested ? (
        <div id={id} className="flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">{displayNested(value)}</div>
      ) : (
        <div className="flex items-center gap-2">
          <input id={id} value={value == null ? '' : String(value)} onChange={(event) => onChange(keepScalarType(value, event.target.value))} className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20" />
          {onRemove && <button type="button" onClick={onRemove} aria-label={`Remove ${labelFor(fieldKey)} field`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"><Trash2 aria-hidden="true" className="h-4 w-4" /></button>}
        </div>
      )}
    </div>
  );
}
