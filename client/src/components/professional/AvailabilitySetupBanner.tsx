'use client';

import { ArrowRight, Calendar, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function AvailabilitySetupBanner({ onSetup }: { onSetup: () => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const router = useRouter();

  if (dismissed) return null;

  const handleSetup = async () => {
    setLoading(true);
    try {
      await onSetup();
      router.push('/professional/availability');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-4 mt-3 mb-0 lg:mx-8 lg:mt-4">
      <div className="flex items-start gap-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center shrink-0">
          <Calendar className="w-5 h-5 text-amber-700 dark:text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
            Set up your availability
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5 leading-relaxed">
            Clients can&apos;t book sessions until you configure your schedule.
          </p>
          <button
            onClick={handleSetup}
            disabled={loading}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-200 hover:underline"
          >
            {loading ? 'Setting up…' : 'Set up now'}
            {!loading && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors"
        >
          <X className="w-3.5 h-3.5 text-amber-600" />
        </button>
      </div>
    </div>
  );
}
