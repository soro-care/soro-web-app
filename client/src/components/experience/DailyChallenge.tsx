'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Flame, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { apiMessage, wellbeingAPI } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { QueryError } from './shared';

export function DailyChallenge() {
  const userId = useAuthStore((state) => state.user?.id);
  const cache = useQueryClient();
  const challenge = useQuery({
    queryKey: ['daily-challenge', userId],
    queryFn: wellbeingAPI.dailyChallenge,
    enabled: !!userId,
  });
  const [draft, setDraft] = useState<{ dateKey: string; answer: string } | null>(null);
  const answer =
    draft && draft.dateKey === challenge.data?.dateKey
      ? draft.answer
      : (challenge.data?.answer ?? '');
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge.data || !answer.trim() || busy) return;
    setBusy(true);
    try {
      await wellbeingAPI.saveDailyChallenge(challenge.data.id, answer.trim());
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['daily-challenge', userId] }),
        cache.invalidateQueries({ queryKey: ['garden', userId] }),
      ]);
      toast.success('Saved for today.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="daily-challenge-panel" aria-labelledby="daily-challenge-title">
      <div className="daily-challenge-meta">
        <div>
          <p className="corner-eyebrow">Today’s reflection</p>
          <p className="daily-challenge-count">
            {challenge.data
              ? `Question ${challenge.data.ordinal} of ${challenge.data.total}`
              : 'A moment for you'}
          </p>
        </div>
        {challenge.data && (
          <span
            className="corner-streak-badge"
            aria-label={`${challenge.data.participationStreak} day streak`}
          >
            <Flame size={17} aria-hidden="true" /> {challenge.data.participationStreak}
          </span>
        )}
      </div>

      {challenge.isPending ? (
        <p role="status" className="py-10 text-sm text-muted-foreground">
          Loading your question…
        </p>
      ) : challenge.isError ? (
        <div className="py-6">
          <QueryError retry={challenge.refetch} />
        </div>
      ) : challenge.data ? (
        <form className="daily-challenge-form" onSubmit={save}>
          <h2 id="daily-challenge-title" className="daily-challenge-question">
            {challenge.data.prompt}
          </h2>
          <label className="sr-only" htmlFor="daily-challenge-answer">
            Your answer
          </label>
          <textarea
            id="daily-challenge-answer"
            className="daily-challenge-answer"
            value={answer}
            onChange={(event) =>
              setDraft({ dateKey: challenge.data!.dateKey, answer: event.target.value })
            }
            maxLength={2000}
            placeholder="Write your answer…"
          />
          <div className="daily-challenge-actions">
            <Link href="/corner" className="daily-challenge-skip">
              Back to my room
            </Link>
            <button
              className="daily-challenge-submit"
              disabled={busy || !answer.trim()}
              type="submit"
            >
              {busy ? (
                <RefreshCw size={17} className="animate-spin" aria-hidden="true" />
              ) : challenge.data.completed ? (
                <Check size={17} aria-hidden="true" />
              ) : (
                <Sparkles size={17} aria-hidden="true" />
              )}
              {busy ? 'Saving…' : challenge.data.completed ? 'Save changes' : 'Save answer'}
            </button>
          </div>
          {challenge.data.completed && (
            <p className="daily-challenge-saved">You showed up for yourself today.</p>
          )}
        </form>
      ) : null}
    </section>
  );
}
