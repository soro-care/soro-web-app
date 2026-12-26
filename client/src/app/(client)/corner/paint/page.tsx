import { CornerPainting } from '@/components/experience/CornerPainting';
import { ExperienceHeader } from '@/components/experience/shared';

export default function CornerPaintPage() {
  return (
    <div className="experience-page max-w-3xl space-y-4">
      <ExperienceHeader
        title="Paint a little"
        subtitle="Make space for a feeling."
        back="/corner"
      />
      <CornerPainting />
    </div>
  );
}
