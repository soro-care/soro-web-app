'use client';

import { surveyPayload, type SurveyAnswers } from '@/lib/survey';
import { useSurveyStore } from '@/lib/stores/surveyStore';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useCallback, useState } from 'react';

export function SurveyGate() {
  const { submit, isSubmitting } = useSurveyStore();
  const [, setDone] = useState(false);

  // Called by the inner survey when the user taps "Find my therapist →"
  const handleComplete = useCallback(
    async (data: SurveyAnswers) => {
      const payload = surveyPayload(data);
      await submit(payload);
      setDone(true);
    },
    [submit],
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[200] bg-[#EEF2F8] dark:bg-background"
    >
      {/* Inline the survey; pass onComplete so we intercept the final action */}
      <InlineSurvey onComplete={handleComplete} isSubmitting={isSubmitting} />
    </motion.div>
  );
}

// ─── Inlined mini-survey (stripped from /survey/page.tsx) ────────────────────
// This is the same component from survey/page.tsx but wired to onComplete.
// Import the full component and override the ResultScreen's button:

import { AssessmentPageInner } from '@/components/shared/Assessment';

function InlineSurvey({
  onComplete,
  isSubmitting,
}: {
  onComplete: (data: SurveyAnswers) => Promise<void>;
  isSubmitting: boolean;
}) {
  return (
    <div className="h-[100dvh] overflow-hidden relative">
      <AssessmentPageInner onComplete={onComplete} />
      {isSubmitting && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-background rounded-2xl px-8 py-6 flex items-center gap-3 shadow-2xl">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-sm font-bold text-foreground">Saving your assessment…</span>
          </div>
        </div>
      )}
    </div>
  );
}
