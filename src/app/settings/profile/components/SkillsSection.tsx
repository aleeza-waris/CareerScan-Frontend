'use client';

import { useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { ProfileFormValues } from '@/lib/validations/profile.schema';

export function SkillsSection() {
  const { control, getFieldState, setValue } = useFormContext<ProfileFormValues>();
  const skills = useWatch({ control, name: 'skills' }) ?? [];
  const [newSkill, setNewSkill] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const skillsError = getFieldState('skills').error;
  const duplicateSkills = skills.some((skill, index) => skills.slice(0, index).some((existing) => existing.trim().toLocaleLowerCase() === skill.trim().toLocaleLowerCase()));
  const emptySkill = skills.some((skill) => !skill.trim());

  function addSkill() {
    const skill = newSkill.trim();
    if (!skill) {
      setAddError('Enter a skill before adding it.');
      return;
    }
    if (skills.some((existing) => existing.trim().toLocaleLowerCase() === skill.toLocaleLowerCase())) {
      setAddError('That skill is already in your profile.');
      return;
    }
    setValue('skills', [...skills, skill], { shouldDirty: true, shouldValidate: true });
    setNewSkill('');
    setAddError(null);
  }

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.02] sm:p-6"
      aria-labelledby="skills-heading"
    >
      <div className="mb-5">
        <h2 id="skills-heading" className="text-lg font-semibold text-charcoal">Skills</h2>
        <p className="mt-1 text-sm text-slate-500">Add skills one at a time and remove any that are no longer relevant.</p>
      </div>
      <ul className="mb-4 flex min-h-9 flex-wrap gap-2" aria-label="Profile skills">
        {skills.map((skill, index) => (
          <li key={`${skill}-${index}`} className="inline-flex items-center gap-1.5 rounded-full bg-[#edf2f8] py-1 pl-3 pr-1.5 text-sm font-medium text-navy">
            {skill}
            <button
              type="button"
              onClick={() => setValue('skills', skills.filter((_, skillIndex) => skillIndex !== index), { shouldDirty: true, shouldValidate: true })}
              aria-label={`Remove ${skill}`}
              className="flex h-6 w-6 items-center justify-center rounded-full text-navy/65 hover:bg-white hover:text-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
        {!skills.length && <li className="text-sm text-slate-500">No skills added yet.</li>}
      </ul>
      <div className="flex max-w-xl flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="new-profile-skill">Add a skill</label>
        <input
          id="new-profile-skill"
          value={newSkill}
          onChange={(event) => { setNewSkill(event.target.value); setAddError(null); }}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addSkill(); } }}
          placeholder="For example, project management"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 text-sm text-charcoal outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
        />
        <Button type="button" variant="outline" onClick={addSkill} className="min-h-11 border-slate-300 px-4 text-navy hover:bg-slate-50">
          <Plus aria-hidden="true" className="h-4 w-4" /> Add skill
        </Button>
      </div>
      {(addError || skillsError?.message || duplicateSkills || emptySkill) && (
        <p className="mt-2 text-xs text-rose-700" role="alert">
          {addError || skillsError?.message || (duplicateSkills ? 'Skills must not contain duplicates.' : 'Remove any empty skill before saving.')}
        </p>
      )}
    </section>
  );
}
