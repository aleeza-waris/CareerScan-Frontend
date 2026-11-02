'use client';

import { ProfileEntrySection } from './ProfileEntrySection';

export function ExperienceSection({ markerKey, markerToken }: { markerKey: string; markerToken: symbol }) {
  return (
    <ProfileEntrySection
      kind="experience"
      markerKey={markerKey}
      markerToken={markerToken}
      title="Work experience"
      description="Add employment history and achievements. Existing custom fields are retained."
    />
  );
}
