import { JournalPanel } from '@/components/experience/Writing';
import { ExperienceHeader } from '@/components/experience/shared';

export default function CornerJournalPage() {
  return (
    <div className="experience-page max-w-4xl space-y-5">
      <ExperienceHeader
        title="Your journal"
        subtitle="A page of your own for gratitude, thoughts, feelings or a kind next step."
        back="/corner"
      />
      <JournalPanel />
    </div>
  );
}
