'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { toast } from 'sonner';
import { apiMessage, wellbeingAPI } from '@/lib/api/wellbeing';
import { apiClient } from '@/lib/api/client';
import { useAuthStore } from '@/lib/stores/authStore';
import { Loading, QueryError } from './shared';
const colors: Record<string, string> = {
  happy: '#b1e1d6',
  neutral: '#8fc5ff',
  sad: '#f6d48b',
  angry: '#ee929f',
  disgusted: '#c5c9f2',
};
export function CornerReport() {
  const user = useAuthStore((s) => s.user?.id),
    q = useQuery({ queryKey: ['mood-report', user], queryFn: wellbeingAPI.report });
  const [consent, setConsent] = useState(false),
    [notes, setNotes] = useState(false),
    [reflection, setReflection] = useState(''),
    [busy, setBusy] = useState(false);
  async function reflect() {
    setBusy(true);
    try {
      const r = await apiClient.post<{ content: string }>(
        '/moods/report/reflection',
        { consent: true, includeNotes: notes },
        { timeout: 35000 },
      );
      setReflection(r.data.content);
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (q.isPending) return <Loading />;
  if (q.isError) return <QueryError retry={q.refetch} />;
  const r = q.data;
  return (
    <div className="space-y-5">
      <section className="experience-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Your last 30 days
            </p>
            <h2 className="mt-2 text-2xl font-bold">A little perspective</h2>
          </div>
          <Link href="/home" className="experience-button">
            Check in
          </Link>
        </div>
        <div className="my-6 grid grid-cols-3 gap-2">
          {[
            [r.total, 'check-ins'],
            [r.recordedDays, 'days recorded'],
            [r.missingDays, 'days without data'],
          ].map(([value, label]) => (
            <div className="rounded-2xl bg-secondary p-3 sm:p-5" key={label}>
              <strong className="text-2xl sm:text-3xl">{value}</strong>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        {r.distribution.length ? (
          <div className="space-y-4" aria-label="Mood distribution">
            {r.distribution.map((d) => (
              <div key={d.mood}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="capitalize">{d.mood}</span>
                  <span>
                    {d.count} check-in{d.count === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-secondary">
                  <div
                    style={{ width: `${(d.count / r.total) * 100}%`, background: colors[d.mood] }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            No check-ins yet. You can start with a single feeling, without writing a note.
          </p>
        )}
        <p className="mt-5 text-sm leading-6 text-muted-foreground">
          {r.interpretation} Sleep was included in {r.sleepEntries} of {r.total} entries; energy in{' '}
          {r.energyEntries}. Missing information stays missing.
        </p>
        <details className="mt-5">
          <summary className="cursor-pointer font-semibold">
            Check-in timeline · most recent 30
          </summary>
          <ol className="mt-4 space-y-3">
            {r.recent.map((e) => (
              <li key={e.id} className="rounded-2xl border p-4">
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="capitalize">
                    {e.mood} · {e.intensity}
                  </strong>
                  <time className="text-sm text-muted-foreground">
                    {new Date(e.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Sleep: {e.sleepHours ?? 'not recorded'}
                  {e.sleepHours != null ? ' hours' : ''} · Energy: {e.energy ?? 'not recorded'}
                  {e.energy != null ? '/5' : ''}
                  {e.context?.length ? ` · ${e.context.join(', ')}` : ''}
                </p>
              </li>
            ))}
          </ol>
        </details>
      </section>
      <section className="experience-card">
        <h2 className="text-xl font-bold">What felt helpful?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Your feedback after completed activities. These are observations; they do not establish
          treatment effects.
        </p>
        <ul className="mt-4 space-y-2">
          {r.activityFeedback.map((a, i) => (
            <li
              key={i}
              className="flex flex-wrap justify-between gap-2 rounded-xl bg-secondary p-3 text-sm"
            >
              <span className="capitalize">{a.activityKey.replaceAll('-', ' ')}</span>
              <span>
                {a.count} response{a.count === 1 ? '' : 's'} · {a.helpful ?? 'no feedback yet'}
              </span>
            </li>
          ))}
          {!r.activityFeedback.length && (
            <li className="text-sm text-muted-foreground">
              Try a tool and optionally tell us whether it helped.
            </li>
          )}
        </ul>
      </section>
      {r.ai.aiEnabled && (
        <section className="experience-card">
          <h2 className="text-xl font-bold">An AI reflection, if you want one</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your selected check-in data will be sent to {r.ai.dataDestination}. This is not a
            diagnosis.
          </p>
          <label className="my-4 flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            I agree to share these check-ins for this reflection.
          </label>
          <label className="mb-4 flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} />
            Also include my notes (optional).
          </label>
          <button
            className="experience-button"
            disabled={!consent || busy || !r.total}
            onClick={reflect}
          >
            {busy ? 'Reflecting…' : 'Help me reflect'}
          </button>
          {reflection && <p className="mt-5 whitespace-pre-wrap leading-7">{reflection}</p>}
        </section>
      )}
    </div>
  );
}
