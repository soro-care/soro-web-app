import { CornerPractices } from '@/components/experience/CornerPractices';
import { ExperienceHeader } from '@/components/experience/shared';

export default function CornerPracticesPage() {
  return (
    <div className="experience-page max-w-5xl space-y-5">
      <ExperienceHeader
        title="Guided practices"
        subtitle="Small, interactive tools and everyday situations for whenever they may help."
        back="/corner"
      />
      <CornerPractices />
    </div>
  );
}
