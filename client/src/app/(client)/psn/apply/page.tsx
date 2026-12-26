'use client';
import { PsnBanner as PSNBanner } from '@/components/shared/PsnBanner';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { psnAPI } from '@/lib/api/psn';
import { toast } from 'sonner';

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

interface FormData {
  motivation: string;
  canCommit: '' | 'yes' | 'no';
  willingToPay: '' | 'yes' | 'no';
  mentalhealthIdea: string;
  heardFrom: string;
  heardFromOther: string;
  researchTopic: string;
}

const INIT: FormData = {
  motivation: '',
  canCommit: '',
  willingToPay: '',
  mentalhealthIdea: '',
  heardFrom: '',
  heardFromOther: '',
  researchTopic: '',
};

const HEARD_FROM = ['Class Page', 'WhatsApp', 'Friends', 'Posters', 'Other'];

const RESEARCH_TOPICS = [
  'Stigma reduction in student communities',
  'Anxiety and academic performance in Nigerian universities',
  'Social media and mental health among Gen Z',
  'Substance use patterns in tertiary institutions',
  'Help-seeking behaviour among young Nigerians',
  'Grief and loss support in student populations',
];

const STEPS = [
  { id: 1, label: 'Motivation', emoji: '💙' },
  { id: 2, label: 'Commitment', emoji: '📅' },
  { id: 3, label: 'Context', emoji: '🔬' },
  { id: 4, label: 'Review', emoji: '✅' },
];

// ─────────────────────────────────────────────────────────────
// BANNER
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// YES / NO SELECTOR
// ─────────────────────────────────────────────────────────────

function YesNo({
  value,
  onChange,
}: {
  value: '' | 'yes' | 'no';
  onChange: (v: 'yes' | 'no') => void;
}) {
  return (
    <div className="flex gap-3">
      {(['yes', 'no'] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`flex-1 py-3.5 rounded-2xl text-sm font-bold border transition-all capitalize
          ${
            value === v
              ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/25'
              : 'border-gray-200 dark:border-white/10 text-foreground hover:border-primary/30'
          }`}
        >
          {v.charAt(0).toUpperCase() + v.slice(1)}
        </button>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────

export default function PSNApplyPage() {
  const router = useRouter();
  const availability = useQuery({
    queryKey: ['psn-availability'],
    queryFn: psnAPI.getStatus,
    retry: false,
  });

  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);

  const [form, setForm] = useState<FormData>(INIT);

  const [errors, setErrors] = useState<Partial<Record<keyof FormData | 'general', string>>>({});

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // ───────────────────────────────────────────────────────────
  // HELPERS
  // ───────────────────────────────────────────────────────────

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) =>
    setForm((f) => ({
      ...f,
      [k]: v,
    }));

  const clearErr = (k: keyof FormData) =>
    setErrors((e) => {
      const next = { ...e };
      delete next[k];
      return next;
    });

  const inputCls = (field: keyof FormData) =>
    `w-full px-4 py-3.5 bg-gray-50 dark:bg-white/5 border rounded-2xl text-sm text-foreground placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-primary transition-all ${
      errors[field] ? 'border-red-400 dark:border-red-500' : 'border-gray-200 dark:border-white/10'
    }`;

  // ───────────────────────────────────────────────────────────
  // VALIDATION
  // ───────────────────────────────────────────────────────────

  const validate = (): boolean => {
    const e: typeof errors = {};

    if (step === 1) {
      if (form.motivation.trim().length < 30) {
        e.motivation = 'Please write at least 30 characters';
      }
    }

    if (step === 2) {
      if (!form.canCommit) {
        e.canCommit = 'Please select an option';
      }

      if (!form.willingToPay) {
        e.willingToPay = 'Please select an option';
      }
    }

    if (step === 3) {
      if (!form.heardFrom) {
        e.heardFrom = 'Please select how you heard about PSN';
      }

      if (form.heardFrom === 'Other' && !form.heardFromOther.trim()) {
        e.heardFromOther = 'Please specify';
      }
    }

    setErrors(e);

    return Object.keys(e).length === 0;
  };

  // ───────────────────────────────────────────────────────────
  // NAVIGATION
  // ───────────────────────────────────────────────────────────

  const goNext = () => {
    if (!validate()) return;

    setDir(1);

    if (step < 4) {
      setStep((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const goBack = () => {
    setDir(-1);

    if (step > 1) {
      setStep((prev) => prev - 1);
    } else {
      router.back();
    }
  };

  // ───────────────────────────────────────────────────────────
  // SUBMIT
  // ───────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    setSubmitting(true);

    try {
      await psnAPI.apply({
        motivation: form.motivation,

        availability:
          form.canCommit === 'yes'
            ? 'Available — can commit to 2 sessions/week for 4 weeks'
            : 'May need flexible scheduling — discussed further',

        experience:
          form.mentalhealthIdea.trim() ||
          form.researchTopic ||
          'No prior formal peer support experience',
      });

      toast.success('Application submitted successfully');

      setSubmitted(true);
    } catch (err: unknown) {
      const message = (
        err as {
          response?: {
            data?: {
              message?: string;
            };
          };
        }
      ).response?.data?.message;

      if (typeof message === 'string' && message.toLowerCase().includes('already')) {
        toast.error('You have already submitted an application.');

        setSubmitted(true);
      } else {
        toast.error(message || 'Submission failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ───────────────────────────────────────────────────────────
  // ANIMATION
  // ───────────────────────────────────────────────────────────

  const variants = {
    enter: (d: number) => ({
      x: d > 0 ? 36 : -36,
      opacity: 0,
    }),

    center: {
      x: 0,
      opacity: 1,
    },

    exit: (d: number) => ({
      x: d > 0 ? -36 : 36,
      opacity: 0,
    }),
  };

  if (!availability.isPending && !availability.data?.applicationsOpen) {
    return (
      <div className="min-h-screen bg-background">
        <PSNBanner onBack={() => router.push('/psn')} />
        <main className="mx-auto max-w-2xl px-5 pb-28 pt-8">
          <section className="experience-card border-dashed bg-muted/50 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ArrowRight className="rotate-90" size={22} aria-hidden="true" />
            </div>
            <h1 className="mt-5 text-2xl font-bold">Applications opening soon</h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
              We’re preparing the next Peer Support Network cohort. We’ll share the programme dates,
              eligibility, time commitment, cost and support available before accepting
              applications. This page will reopen when the team is ready to receive applications.
            </p>
            {availability.isError && (
              <p className="mt-3 text-xs text-muted-foreground">
                Programme availability could not be refreshed, so applications remain closed for
                now.
              </p>
            )}
            <button
              type="button"
              disabled
              className="mt-6 min-h-12 cursor-not-allowed rounded-full bg-muted px-6 font-semibold text-muted-foreground"
            >
              Applications are closed
            </button>
            <div className="mt-4">
              <button
                type="button"
                onClick={() => router.push('/psn')}
                className="min-h-11 px-3 text-sm font-semibold text-primary underline underline-offset-4"
              >
                Back to PSN learning
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────
  // SUCCESS SCREEN
  // ───────────────────────────────────────────────────────────

  if (submitted) {
    const SPARKLES = [
      { top: '14%', left: '54%', color: '#22c55e', size: 10 },
      { top: '18%', left: '38%', color: '#f97316', size: 7 },
      { top: '22%', left: '70%', color: '#ec4899', size: 6 },
      { top: '38%', left: '20%', color: '#3b82f6', size: 8 },
      { top: '38%', left: '79%', color: '#06b6d4', size: 10 },
      { top: '55%', left: '72%', color: '#f97316', size: 9 },
      { top: '58%', left: '30%', color: '#ec4899', size: 6 },
      { top: '65%', left: '54%', color: '#06b6d4', size: 10 },
      { top: '48%', left: '15%', color: '#a855f7', size: 6 },
    ];

    return (
      <div className="min-h-screen bg-white dark:bg-background">
        <PSNBanner onBack={() => router.push('/psn')} />

        <div className="relative -mt-8 rounded-t-[2rem] bg-white dark:bg-background min-h-screen px-5 pt-10 pb-32 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] flex flex-col items-center text-center">
          <div className="relative w-40 h-48 mx-auto mb-4">
            {SPARKLES.map((s, i) => (
              <motion.div
                key={i}
                className="absolute rounded-sm"
                style={{
                  top: s.top,
                  left: s.left,
                  width: s.size,
                  height: s.size,
                  backgroundColor: s.color,
                  clipPath:
                    'polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)',
                }}
                initial={{ scale: 0, rotate: 0 }}
                animate={{ scale: 1, rotate: 180 }}
                transition={{
                  delay: 0.3 + i * 0.06,
                  type: 'spring',
                  damping: 12,
                }}
              />
            ))}

            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                type: 'spring',
                damping: 14,
                delay: 0.1,
              }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <svg viewBox="0 0 100 100" className="w-32 h-32">
                <path
                  fill="#022b57"
                  d="M50 5
                  C52 0 58 0 60 5
                  C62 10 68 9 71 13
                  C74 17 73 23 77 26
                  C81 29 87 28 89 33
                  C91 38 88 43 90 48
                  C92 53 97 56 97 62
                  C97 68 92 71 91 76
                  C90 81 93 87 90 91
                  C87 95 81 95 77 98
                  C73 101 71 107 66 108
                  C61 109 57 105 52 106
                  C47 107 44 111 39 110
                  C34 109 32 103 28 101
                  C24 99 18 101 15 97
                  C12 93 14 87 12 83
                  C10 79 5 77 4 72
                  C3 67 7 62 6 57
                  C5 52 1 48 1 43
                  C1 38 5 34 6 29
                  C7 24 5 18 8 14
                  C11 10 17 10 21 7
                  C25 4 26 -2 31 -2
                  C36 -2 39 3 44 3
                  C47 3 48 7 50 5Z"
                />
              </svg>

              <CheckCircle2 className="absolute w-14 h-14 text-white" strokeWidth={2.5} />
            </motion.div>
          </div>

          <h1 className="text-2xl font-bold text-foreground mb-3">Application Submitted</h1>

          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed mb-8">
            Your PSN application has been received and is currently under review. We’ll notify you
            once your application status is updated.
          </p>

          <button
            onClick={() => router.push('/psn')}
            className="w-full max-w-xs py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:bg-primary-600 active:scale-[0.98] transition-all"
          >
            Check Status
          </button>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────
  // PAGE
  // ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-white dark:bg-background">
      <PSNBanner onBack={goBack} />

      <div className="relative -mt-8 rounded-t-[2rem] bg-white dark:bg-background min-h-screen px-5 pt-7 pb-28 shadow-[0_-4px_24px_rgba(0,0,0,0.08)]">
        {/* STEP INDICATOR */}

        <div className="flex items-center justify-between mb-7">
          {STEPS.map((s, i) => {
            const done = s.id < step;
            const active = s.id === step;

            return (
              <div key={s.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all
                    ${
                      done
                        ? 'bg-primary text-primary-foreground'
                        : active
                          ? 'bg-white dark:bg-primary-900 border-2 border-primary text-primary'
                          : 'bg-gray-100 dark:bg-white/5 text-gray-400'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : s.emoji}
                  </div>

                  <span
                    className={`text-[10px] font-semibold whitespace-nowrap ${
                      active ? 'text-primary' : 'text-gray-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>

                {i < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-px mx-1 mb-4 ${
                      done ? 'bg-primary' : 'bg-gray-200 dark:bg-white/10'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* CONTENT */}

        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.18 }}
          >
            {/* STEP 1 */}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-foreground mb-1">Why PSN?</h2>

                  <p className="text-xs text-gray-400 leading-relaxed">
                    Your answers help us improve programme delivery and mental health research.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">
                    Why do you want to join the Peer Support Network?{' '}
                    <span className="text-red-400">*</span>
                  </label>

                  <textarea
                    value={form.motivation}
                    onChange={(e) => {
                      set('motivation', e.target.value);
                      clearErr('motivation');
                    }}
                    rows={5}
                    placeholder="Tell us what motivates you to support student mental health..."
                    className={`${inputCls('motivation')} resize-none`}
                  />

                  <div className="flex items-center justify-between mt-1">
                    {errors.motivation && (
                      <p className="text-xs text-red-500">{errors.motivation}</p>
                    )}

                    <span
                      className={`text-xs ml-auto ${
                        form.motivation.length < 30
                          ? 'text-gray-400'
                          : 'text-emerald-500 font-semibold'
                      }`}
                    >
                      {form.motivation.length} / 30+
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2 */}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-foreground mb-1">Your Commitment</h2>

                  <p className="text-xs text-gray-400 leading-relaxed">
                    These responses help us plan programme scheduling and support.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">
                    Can you commit to 2 sessions per week for 4 weeks?{' '}
                    <span className="text-red-400">*</span>
                  </label>

                  <YesNo
                    value={form.canCommit}
                    onChange={(v) => {
                      set('canCommit', v);
                      clearErr('canCommit');
                    }}
                  />

                  {errors.canCommit && (
                    <p className="text-xs text-red-500 mt-1">{errors.canCommit}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">
                    Are you willing to pay a refundable ₦2,000 commitment fee if selected?{' '}
                    <span className="text-red-400">*</span>
                  </label>

                  <YesNo
                    value={form.willingToPay}
                    onChange={(v) => {
                      set('willingToPay', v);
                      clearErr('willingToPay');
                    }}
                  />

                  {errors.willingToPay && (
                    <p className="text-xs text-red-500 mt-1">{errors.willingToPay}</p>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3 */}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-foreground mb-1">Ideas & Context</h2>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">
                    Share a mental health awareness idea (optional)
                  </label>

                  <textarea
                    value={form.mentalhealthIdea}
                    onChange={(e) => set('mentalhealthIdea', e.target.value)}
                    rows={4}
                    placeholder="Share your idea..."
                    className={`${inputCls('mentalhealthIdea')} resize-none`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">
                    Research topic of interest (optional)
                  </label>

                  <div className="space-y-2">
                    {RESEARCH_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() =>
                          set('researchTopic', form.researchTopic === topic ? '' : topic)
                        }
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm text-left transition-all
                        ${
                          form.researchTopic === topic
                            ? 'bg-primary/5 border-primary text-primary font-semibold'
                            : 'border-gray-200 dark:border-white/10 text-foreground hover:border-primary/30'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0
                        ${
                          form.researchTopic === topic
                            ? 'border-primary'
                            : 'border-gray-300 dark:border-gray-600'
                        }`}
                        >
                          {form.researchTopic === topic && (
                            <div className="w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>

                        {topic}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">
                    How did you hear about PSN? <span className="text-red-400">*</span>
                  </label>

                  <div className="space-y-2">
                    {HEARD_FROM.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          set('heardFrom', opt);
                          clearErr('heardFrom');
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm text-left transition-all
                        ${
                          form.heardFrom === opt
                            ? 'bg-primary/5 border-primary text-primary font-semibold'
                            : 'border-gray-200 dark:border-white/10 text-foreground hover:border-primary/30'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0
                        ${
                          form.heardFrom === opt
                            ? 'border-primary'
                            : 'border-gray-300 dark:border-gray-600'
                        }`}
                        >
                          {form.heardFrom === opt && (
                            <div className="w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>

                        {opt}
                      </button>
                    ))}
                  </div>

                  {errors.heardFrom && (
                    <p className="text-xs text-red-500 mt-1">{errors.heardFrom}</p>
                  )}

                  <AnimatePresence>
                    {form.heardFrom === 'Other' && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="mt-3"
                      >
                        <input
                          type="text"
                          value={form.heardFromOther}
                          onChange={(e) => {
                            set('heardFromOther', e.target.value);

                            clearErr('heardFromOther');
                          }}
                          placeholder="Please specify..."
                          className={inputCls('heardFromOther')}
                        />

                        {errors.heardFromOther && (
                          <p className="text-xs text-red-500 mt-1">{errors.heardFromOther}</p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* STEP 4 */}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-foreground">Review & Submit</h2>

                <div className="bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-2xl p-4">
                  <p className="text-[11px] font-black text-gray-400 uppercase tracking-wide mb-4">
                    Your Application
                  </p>

                  {[
                    {
                      label: 'Motivation',
                      value: form.motivation,
                    },
                    {
                      label: 'Can Commit',
                      value: form.canCommit === 'yes' ? '✅ Yes' : '❌ No',
                    },
                    {
                      label: 'Commitment Fee',
                      value: form.willingToPay === 'yes' ? '✅ Yes' : '❌ No',
                    },
                    {
                      label: 'Research Topic',
                      value: form.researchTopic || '(not selected)',
                    },
                    {
                      label: 'Awareness Idea',
                      value: form.mentalhealthIdea || '(not provided)',
                    },
                    {
                      label: 'Heard From',
                      value: form.heardFrom === 'Other' ? form.heardFromOther : form.heardFrom,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-start justify-between gap-3 text-sm py-2 border-b border-gray-100 dark:border-white/5 last:border-0"
                    >
                      <span className="text-gray-400 shrink-0">{item.label}</span>

                      <span className="font-semibold text-foreground text-right line-clamp-2 max-w-[55%]">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* NAVIGATION */}

        <div className="flex gap-3 mt-8">
          <button
            onClick={goBack}
            type="button"
            className="flex-1 py-4 rounded-full border border-gray-200 dark:border-white/10 text-sm font-bold text-foreground hover:bg-gray-50 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <button
            onClick={goNext}
            disabled={submitting}
            type="button"
            className="flex-[2] py-4 rounded-full bg-primary text-primary-foreground font-bold text-sm hover:bg-primary-600 active:scale-[0.98] disabled:opacity-60 transition-all shadow-md shadow-primary/25 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Submitting...
              </>
            ) : step < 4 ? (
              <>
                Next
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                Submit Application
                <CheckCircle2 className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
