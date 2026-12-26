'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Link from 'next/link';
import { Play, Pause, Check } from 'lucide-react';
import {
  ExperienceHeader,
  Loading,
  QueryError,
  SupportLink,
  usePreferences,
} from '@/components/experience/shared';
import { AvatarArt } from '@/components/experience/AvatarArt';
import { apiMessage, wellbeingAPI, type ActivityRecord } from '@/lib/api/wellbeing';
export default function ToolPage() {
  const { key } = useParams<{ key: string }>();
  return <GuidedTool key={key} activityKey={key} />;
}
function GuidedTool({ activityKey: key }: { activityKey: string }) {
  const prefs = usePreferences(),
    cache = useQueryClient();
  const catalog = useQuery({ queryKey: ['wellbeing-catalog'], queryFn: wellbeingAPI.catalog });
  const [session, setSession] = useState<ActivityRecord | null>(null),
    [running, setRunning] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [step, setStep] = useState(0),
    [choice, setChoice] = useState<number | null>(null),
    [busy, setBusy] = useState(false),
    [duration, setDuration] = useState(300),
    [feedback, setFeedback] = useState(''),
    [moodAfter, setMoodAfter] = useState('');
  const tick = useRef(0);
  const a = catalog.data?.activities.find((a) => a.key === key),
    story = catalog.data?.scenarios.find((s) => s.key === key);
  useEffect(() => {
    if (!running) return;
    tick.current = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      // Capture the delta before scheduling React's update: the ref may already
      // contain the next tick when a deferred updater actually runs.
      const delta = Math.max(0, now - tick.current) / 1000;
      tick.current = now;
      setElapsed((e) => e + delta);
    }, 200);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (!running || a?.kind !== 'breathing') return;
    const stop = setTimeout(() => setRunning(false), Math.max(0, duration - elapsed) * 1000);
    return () => clearTimeout(stop);
  }, [elapsed, running, a?.kind, duration]);
  async function start() {
    if (session) {
      setRunning(true);
      return;
    }
    setBusy(true);
    try {
      setSession(await wellbeingAPI.start(key));
      setRunning(true);
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function finish() {
    if (!session) return;
    setBusy(true);
    try {
      setSession(await wellbeingAPI.complete(session.id, moodAfter || undefined));
      setRunning(false);
      await cache.invalidateQueries({ queryKey: ['garden'] });
      await cache.invalidateQueries({ queryKey: ['mood-report'] });
      toast.success('A moment of care, saved.');
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function rate(value: string) {
    if (!session) return;
    setBusy(true);
    try {
      await wellbeingAPI.feedback(session.id, value);
      setFeedback(value);
      await cache.invalidateQueries({ queryKey: ['mood-report'] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (catalog.isPending) return <Loading />;
  if (catalog.isError) return <QueryError retry={catalog.refetch} />;
  if (!a && !story)
    return (
      <div className="experience-page">
        <ExperienceHeader title="Tool not found" />
        <Link href="/corner">Back to your corner</Link>
      </div>
    );
  const cycle = (a?.inhale || 5) + (a?.exhale || 5),
    phase = elapsed % cycle,
    inhale = phase < (a?.inhale || 5),
    remaining = Math.ceil((inhale ? a?.inhale || 5 : cycle) - phase);
  const ready =
    elapsed >= (a?.minSeconds || 5) &&
    (story ? choice !== null : a?.kind === 'steps' ? step === a.steps.length - 1 : true);
  return (
    <div className="experience-page max-w-3xl">
      <ExperienceHeader
        title={a?.title || story!.title}
        subtitle={a?.description || story!.setting}
        back="/corner"
      />
      <section className="experience-card text-center">
        {session?.completedAt ? (
          <>
            <AvatarArt kind="sprout" className="mx-auto w-32" />
            <h2 className="mt-4 text-2xl font-bold">You made a little space.</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              There is no perfect result. Thank you for showing up.
            </p>
            <h3 className="mt-7 font-semibold">Was this helpful?</h3>
            <div className="experience-tabs mt-4 justify-center">
              {[
                ['yes', 'Yes'],
                ['partly', 'A little'],
                ['no', 'Not today'],
                ['skip', 'Prefer not to say'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  className="experience-tab"
                  aria-pressed={feedback === v}
                  disabled={busy}
                  onClick={() => rate(v)}
                >
                  {l}
                </button>
              ))}
            </div>
            {feedback && (
              <p role="status" className="mt-3 text-sm text-muted-foreground">
                Feedback saved. It helps you notice what works for you.
              </p>
            )}
            <Link href="/corner" className="experience-button mt-7">
              Back to my corner
            </Link>
          </>
        ) : (
          <>
            {a?.kind === 'breathing' ? (
              <>
                <p className="text-sm leading-6 text-muted-foreground">
                  Sit comfortably. Follow the rhythm only if it feels right. No breath holds. Stop
                  if dizzy or uncomfortable; natural breathing is always okay.
                </p>
                <label className="mt-4 inline-flex items-center gap-3 text-sm">
                  Practice length
                  <select
                    className="experience-input w-auto"
                    value={duration}
                    disabled={!!session}
                    onChange={(e) => setDuration(Number(e.target.value))}
                  >
                    <option value={60}>1 minute</option>
                    <option value={120}>2 minutes</option>
                    <option value={300}>5 minutes</option>
                  </select>
                </label>
                <div className="flex min-h-80 flex-col items-center justify-center gap-10">
                  <div
                    className="breathing-orb flex size-36 items-center justify-center rounded-full"
                    style={{
                      transform:
                        running && !prefs.data?.reducedMotion
                          ? `scale(${inhale ? 1.2 : 0.82})`
                          : undefined,
                    }}
                  >
                    <span className="text-2xl font-bold text-[#10263f]">
                      {running ? remaining : 'Ready'}
                    </span>
                  </div>
                  <p role="status" aria-live="off" className="text-xl font-semibold">
                    {running
                      ? inhale
                        ? 'Breathe in gently'
                        : 'Let it flow out'
                      : session
                        ? 'Paused — breathe naturally'
                        : 'A comfortable breath'}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {Math.floor(elapsed)} seconds practised ·{' '}
                  {Math.max(0, duration - Math.floor(elapsed))} seconds remaining
                </p>
              </>
            ) : story ? (
              <>
                <AvatarArt kind="cloud" className="mx-auto w-28" />
                <p className="my-6 text-lg leading-8">{story.prompt}</p>
                {!session ? (
                  <p className="text-sm text-muted-foreground">
                    This is a fictional situation to explore, without right or wrong scores.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {story.choices.map((c, i) => (
                      <button
                        key={i}
                        className="experience-tab block w-full text-left"
                        aria-pressed={choice === i}
                        onClick={() => setChoice(i)}
                      >
                        {c.label}
                      </button>
                    ))}
                    {choice !== null && (
                      <div className="mt-6 rounded-2xl bg-secondary p-5 text-left">
                        <p className="leading-7">{story.choices[choice].reflection}</p>
                        <p className="mt-3 text-sm leading-6 text-muted-foreground">
                          {story.choices[choice].next}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <AvatarArt kind="wave" className="mx-auto w-28" />
                <p className="my-6 text-xl leading-8">{a!.steps[step]}</p>
                {session && (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Step {step + 1} of {a!.steps.length}
                    </p>
                    <div className="mt-4 flex justify-center gap-3">
                      <button
                        className="experience-tab"
                        disabled={step === 0}
                        onClick={() => setStep((n) => n - 1)}
                      >
                        Previous
                      </button>
                      <button
                        className="experience-button"
                        disabled={step === a!.steps.length - 1}
                        onClick={() => setStep((n) => n + 1)}
                      >
                        Next step
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {!session ? (
                <button className="experience-button" disabled={busy} onClick={start}>
                  <Play size={18} />
                  {busy ? 'Preparing…' : 'Begin'}
                </button>
              ) : (
                <>
                  <button
                    className="experience-tab"
                    onClick={() => (running ? setRunning(false) : start())}
                  >
                    {running ? <Pause size={16} /> : <Play size={16} />}
                    <span className="sr-only">{running ? 'Pause' : 'Resume'}</span>
                  </button>
                  <button className="experience-button" disabled={busy || !ready} onClick={finish}>
                    <Check size={18} />
                    {busy ? 'Saving…' : 'Finish this moment'}
                  </button>
                </>
              )}
            </div>
            {session && (
              <label className="mt-5 block text-sm">
                How do you feel now? (optional)
                <select
                  className="experience-input mx-auto mt-2 max-w-xs"
                  value={moodAfter}
                  onChange={(e) => setMoodAfter(e.target.value)}
                >
                  <option value="">Prefer not to say</option>
                  {['happy', 'neutral', 'sad', 'angry', 'disgusted'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
      </section>
      {a && (
        <p className="my-5 text-xs leading-5 text-muted-foreground">
          A self-help practice adapted from{' '}
          <a href={a.source} target="_blank" rel="noreferrer" className="underline">
            {a.source.includes('nhs.uk')
              ? 'NHS breathing guidance'
              : 'WHO Doing What Matters in Times of Stress'}
          </a>
          . Soro’s interactive adaptation is not a clinical assessment or treatment programme.
        </p>
      )}
      <SupportLink />
    </div>
  );
}
