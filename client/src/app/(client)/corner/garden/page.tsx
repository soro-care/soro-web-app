import { GardenView } from '@/components/experience/Garden';
import { ExperienceHeader } from '@/components/experience/shared';

export default function CornerGardenPage() {
  return (
    <div className="experience-page max-w-4xl space-y-5">
      <ExperienceHeader
        title="Your garden"
        subtitle="Growth celebrates participation, not a wellbeing score. Plants never wither."
        back="/corner"
      />
      <GardenView />
    </div>
  );
}
