import { DailyChallenge } from '@/components/experience/DailyChallenge';
import { ExperienceHeader } from '@/components/experience/shared';

export default function CornerChallengePage() {
  return (
    <div className="experience-page max-w-3xl space-y-5">
      <ExperienceHeader title="Daily challenge" back="/corner" />
      <DailyChallenge />
    </div>
  );
}
