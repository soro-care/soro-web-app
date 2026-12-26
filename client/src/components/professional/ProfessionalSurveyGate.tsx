'use client';

import { surveyAPI } from '@/lib/api/survey';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

const SPECIALIZATIONS = [
  'Clinical Psychology',
  'Counselling Psychology',
  'Psychiatry',
  'Cognitive Behavioral Therapy',
  'Trauma & PTSD',
  'Relationship Therapy',
  'Grief & Bereavement',
  'Addiction Counselling',
  'Peer Counselling',
  'Other',
];

const YEARS_OPTIONS = ['< 1 year', '1–3 years', '4–7 years', '8–15 years', '15+ years'];

const gc =
  'bg-white/70 dark:bg-white/5 border border-[#C8D5E8] dark:border-white/8 backdrop-blur-sm';

interface ProSurveyData {
  specialization: string;
  yearsExp: string;
  approach: string[];
  isPeer: boolean;
}

const INIT: ProSurveyData = { specialization: '', yearsExp: '', approach: [], isPeer: false };

const APPROACHES = [
  'CBT',
  'DBT',
  'Person-Centred',
  'Psychodynamic',
  'Mindfulness-Based',
  'Solution-Focused',
  'Narrative Therapy',
  'EMDR',
  'Group Therapy',
  'Crisis Intervention',
];

export function ProfessionalSurveyGate({ onComplete }: { onComplete: () => void }) {
  const [data, setData] = useState<ProSurveyData>(INIT);
  const [step, setStep] = useState(0); // 0=intro, 1=spec, 2=years, 3=approach, 4=done
  const [saving, setSaving] = useState(false);

  const toggle = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const submit = async () => {
    setSaving(true);
    try {
      // Professionals submit a trimmed survey too — maps concerns to their specialization
      await surveyAPI.submit({
        ageRange: '26+',
        gender: 'Prefer not to say',
        concerns: [data.specialization || 'General counselling'],
        diagnosed: 'No',
      });
      toast.success('Profile saved!');
      onComplete();
    } catch {
      toast.error('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[200] bg-[#EEF2F8] dark:bg-background flex flex-col max-w-sm mx-auto"
    >
      <div className="flex-1 overflow-y-auto flex flex-col">
        <AnimatePresence mode="wait">
          {/* Step 0 — Intro */}
          {step === 0 && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              className="flex-1 flex flex-col items-center justify-center px-6 gap-6 text-center"
            >
              <div className="text-5xl">👋</div>
              <div>
                <h2 className="text-2xl font-bold font-serif italic text-foreground mb-2">
                  Welcome to your portal
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                  Let&apos;s set up your professional profile in 3 quick steps so clients can find
                  and book you.
                </p>
              </div>
              <button
                onClick={() => setStep(1)}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 flex items-center justify-center gap-2"
              >
                Get started <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[10px] text-gray-400">Takes about 1 minute</p>
            </motion.div>
          )}

          {/* Step 1 — Specialization */}
          {step === 1 && (
            <motion.div
              key="spec"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              className="flex-1 flex flex-col px-5 py-6 gap-4"
            >
              <div className="h-1.5 bg-[#D0DCE8] dark:bg-white/10 rounded-full overflow-hidden mb-2">
                <div className="h-full bg-primary rounded-full w-1/3" />
              </div>
              <h2 className="text-2xl font-bold font-serif italic text-foreground">
                What&apos;s your specialization?
              </h2>
              <div className="flex flex-col gap-2 flex-1 overflow-y-auto">
                {SPECIALIZATIONS.map((s) => {
                  const active = data.specialization === s;
                  return (
                    <button
                      key={s}
                      onClick={() => setData((d) => ({ ...d, specialization: s }))}
                      className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border text-left text-sm font-semibold transition-all ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                          : `${gc} text-foreground`
                      }`}
                    >
                      <span className="flex-1">{s}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setStep(2)}
                disabled={!data.specialization}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 disabled:opacity-40 flex items-center justify-center gap-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {/* Step 2 — Years */}
          {step === 2 && (
            <motion.div
              key="years"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              className="flex-1 flex flex-col px-5 py-6 gap-4"
            >
              <div className="h-1.5 bg-[#D0DCE8] dark:bg-white/10 rounded-full overflow-hidden mb-2">
                <div className="h-full bg-primary rounded-full w-2/3" />
              </div>
              <h2 className="text-2xl font-bold font-serif italic text-foreground">
                Years of experience?
              </h2>
              <div className="flex flex-col gap-2 flex-1">
                {YEARS_OPTIONS.map((y) => {
                  const active = data.yearsExp === y;
                  return (
                    <button
                      key={y}
                      onClick={() => setData((d) => ({ ...d, yearsExp: y }))}
                      className={`flex items-center gap-3 px-4 py-4 rounded-2xl border text-sm font-semibold transition-all ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                          : `${gc} text-foreground`
                      }`}
                    >
                      <span className="flex-1">{y}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setStep(3)}
                disabled={!data.yearsExp}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 disabled:opacity-40 flex items-center justify-center gap-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {/* Step 3 — Approach */}
          {step === 3 && (
            <motion.div
              key="approach"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              className="flex-1 flex flex-col px-5 py-6 gap-4"
            >
              <div className="h-1.5 bg-[#D0DCE8] dark:bg-white/10 rounded-full overflow-hidden mb-2">
                <div className="h-full bg-primary rounded-full w-full" />
              </div>
              <h2 className="text-2xl font-bold font-serif italic text-foreground">
                Therapeutic approaches?
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Select all that apply.</p>
              <div className="flex flex-wrap gap-2 flex-1">
                {APPROACHES.map((a) => {
                  const active = data.approach.includes(a);
                  return (
                    <button
                      key={a}
                      onClick={() => setData((d) => ({ ...d, approach: toggle(d.approach, a) }))}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25'
                          : `${gc} text-gray-600 dark:text-gray-300`
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>

              {/* Peer counselor toggle */}
              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => setData((d) => ({ ...d, isPeer: !d.isPeer }))}
                  className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${data.isPeer ? 'bg-primary' : 'bg-[#D0DCE8] dark:bg-white/15'}`}
                >
                  <div
                    className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${data.isPeer ? 'left-[22px]' : 'left-0.5'}`}
                  />
                </div>
                <span className="text-sm font-semibold text-foreground">
                  I&apos;m a peer counselor
                </span>
              </label>

              <button
                onClick={submit}
                disabled={saving}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving…
                  </>
                ) : (
                  <>
                    Finish setup <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
