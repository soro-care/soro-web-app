'use client';
import { Suspense } from 'react';
import { SafeSpaceExperience } from '@/components/experience/SafeSpaceExperience';

export default function SafeSpacePage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-6">
          Opening your space…
        </p>
      }
    >
      <SafeSpaceExperience />
    </Suspense>
  );
}
