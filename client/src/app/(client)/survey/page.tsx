'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api/client';
import { apiMessage, wellbeingAPI } from '@/lib/api/wellbeing';
import { ExperienceHeader, Loading, QueryError } from '@/components/experience/shared';
import { AvatarArt } from '@/components/experience/AvatarArt';
function SurveyFlow() {
  const params = useSearchParams(),
    stage =
      params.get('stage') === 'progressive'
        ? 'progressive'
        : params.get('stage') === 'professional-intake'
          ? 'professional-intake'
          : 'onboarding';
  const catalog = useQuery({ queryKey: ['wellbeing-catalog'], queryFn: wellbeingAPI.catalog });
  const [step, setStep] = useState(0),
    [answers, setAnswers] = useState<Record<string, string>>({}),
    [research, setResearch] = useState(false),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  const questions =
    catalog.data?.questions.filter((q) => stage === 'professional-intake' || q.stage === stage) ||
    [];
  const q = questions[step];
  async function save() {
    setBusy(true);
    try {
      await apiClient.post('/wellbeing/assessments', {
        kind: stage,
        answers: Object.entries(answers).map(([id, value]) => ({ id, value })),
        researchConsent: research,
      });
      setSaved(true);
      toast.success('Your optional answers are saved privately.');
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (catalog.isPending) return <Loading />;
  if (catalog.isError) return <QueryError retry={catalog.refetch} />;
  return (
    <div className="experience-page max-w-3xl">
      <ExperienceHeader
        title={
          stage === 'professional-intake'
            ? 'Preparing for a conversation'
            : stage === 'progressive'
              ? 'A little more context'
              : 'Make Soro feel like yours'
        }
        subtitle="Optional questions. You can skip any question or come back later."
      />
      <div className="blue-banner mb-5 flex items-center gap-5 p-6">
        <AvatarArt kind="sun" className="w-20 shrink-0" />
        <p className="text-lg font-semibold">A few questions. No labels, no scores, no pressure.</p>
      </div>
      <section className="experience-card">
        {saved ? (
          <div className="text-center">
            <AvatarArt kind="sprout" className="mx-auto w-28" />
            <h2 className="mt-5 text-2xl font-bold">You’re all set, at your own pace.</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              These reflections are not a clinical assessment. You can view or remove your data from
              your account controls.
            </p>
            <Link className="experience-button mt-6" href="/corner">
              Enter my corner
            </Link>
          </div>
        ) : q ? (
          <>
            <div className="mb-6">
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>{stage === 'onboarding' ? 'A gentle start' : 'Optional reflection'}</span>
                <span>
                  {step + 1} of {questions.length}
                </span>
              </div>
              <div className="h-2 rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${((step + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>
            <h2 className="text-xl font-bold">{q.title}</h2>
            <fieldset className="mt-5 space-y-3">
              <legend className="sr-only">Choose an answer</legend>
              {q.options.map((value) => (
                <label
                  key={value}
                  className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm ${answers[q.id] === value ? 'border-primary bg-secondary' : 'bg-background'}`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    checked={answers[q.id] === value}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: value }))}
                  />
                  {value}
                </label>
              ))}
            </fieldset>
            <div className="mt-6 flex flex-wrap justify-between gap-3">
              <button
                className="experience-tab"
                disabled={step === 0}
                onClick={() => setStep((n) => n - 1)}
              >
                Back
              </button>
              <button
                className="experience-tab"
                onClick={() => {
                  setAnswers((a) => {
                    const next = { ...a };
                    delete next[q.id];
                    return next;
                  });
                  setStep((n) => n + 1);
                }}
              >
                Skip question
              </button>
              <button
                className="experience-button"
                onClick={() => setStep((n) => n + 1)}
                disabled={!answers[q.id]}
              >
                Continue
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold">Save what you chose.</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              {Object.keys(answers).length} optional answers.{' '}
              {stage === 'professional-intake'
                ? 'Stored separately as preparation for professional support. Sharing with a practitioner needs a separate consented flow.'
                : 'Stored separately from any professional intake.'}
            </p>
            <label className="mt-6 flex items-start gap-3 rounded-2xl bg-secondary p-4 text-sm leading-6">
              <input
                className="mt-1"
                type="checkbox"
                checked={research}
                onChange={(e) => setResearch(e.target.checked)}
              />
              <span>
                I’m interested in future wellbeing research (optional). Keep these longitudinal
                answers for research readiness. No data is released to researchers; a reviewed
                protocol and separate study-specific consent are required before research use. I can
                withdraw this preference.
              </span>
            </label>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="experience-button"
                onClick={save}
                disabled={busy || !Object.keys(answers).length}
              >
                {busy ? 'Saving…' : 'Save my answers'}
              </button>
              <Link className="experience-tab" href="/home">
                Continue without saving
              </Link>
            </div>
          </>
        )}
      </section>
      {!saved && (
        <Link
          href="/home"
          className="mt-5 inline-flex min-h-11 items-center text-sm text-muted-foreground underline"
        >
          Maybe later — return home
        </Link>
      )}
    </div>
  );
}
export default function SurveyPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SurveyFlow />
    </Suspense>
  );
}
