'use client';

import { ProfileEntrySection } from './ProfileEntrySection';

export function EducationSection({ markerKey, markerToken }: { markerKey: string; markerToken: symbol }) {
  return (
    <ProfileEntrySection
      kind="education"
      markerKey={markerKey}
      markerToken={markerToken}
      title="Education"
      description="Add qualifications and study details. Existing custom fields are retained."
    />
  );
}
