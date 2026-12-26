///Users/mac/Desktop/soro-web-app/client/src/app/(client)/survey/page.tsx
'use client';

import { surveyAPI } from '@/lib/api/survey';
import { surveyPayload } from '@/lib/survey';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  Moon,
  Shield,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';

// ─── Design tokens (SORO system) ─────────────────────────────────────────────
// bg-[#EEF2F8] dark:bg-background
// card: rgba(255,255,255,0.60) dark:rgba(3,83,164,0.10), border #C8D5E8
// primary: #0353a4
// heading: font-serif italic text-[#1a2e4a] dark:text-white

const TOTAL = 12; // total question slides (not counting consent + result)

// ─── Types ────────────────────────────────────────────────────────────────────
interface SurveyData {
  goal: string[];
  mood: number; // 1-5
  stressLevel: number; // 1-10
  sleepQuality: number; // 0-4  (index into sleep options)
  copingStyles: string[];
  substances: string[];
  previousHelp: string;
  medications: string[];
  symptoms: string[];
  selfDescribe: string[];
  age: number;
  sessionType: string;
}

interface SurveyStepProps {
  data: SurveyData;
  set: (patch: Partial<SurveyData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const INIT: SurveyData = {
  goal: [],
  mood: 3,
  stressLevel: 5,
  sleepQuality: 2,
  copingStyles: [],
  substances: [],
  previousHelp: '',
  medications: [],
  symptoms: [],
  selfDescribe: [],
  age: 20,
  sessionType: '',
};

// ─── Question meta ─────────────────────────────────────────────────────────────
const GOAL_OPTIONS = [
  { id: 'stress', label: 'Manage stress', emoji: '😤' },
  { id: 'anxiety', label: 'Reduce anxiety', emoji: '🌊' },
  { id: 'depression', label: 'Work through depression', emoji: '🌧️' },
  { id: 'trauma', label: 'Cope with trauma', emoji: '🛡️' },
  { id: 'sleep', label: 'Improve my sleep', emoji: '😴' },
  { id: 'growth', label: 'Personal growth', emoji: '🌱' },
  { id: 'relationships', label: 'Relationship issues', emoji: '💙' },
  { id: 'explore', label: 'Just exploring', emoji: '🔍' },
];

const MOOD_META = [
  { emoji: '😖', label: 'Very bad', color: '#ef4444' },
  { emoji: '😕', label: 'Bad', color: '#f97316' },
  { emoji: '😐', label: 'Neutral', color: '#eab308' },
  { emoji: '🙂', label: 'Good', color: '#84cc16' },
  { emoji: '😄', label: 'Very good', color: '#22c55e' },
];

const SLEEP_OPTIONS = [
  { label: 'Worst', sub: '< 3 hours', emoji: '😵', color: '#8b5cf6' },
  { label: 'Poor', sub: '3–4 hours', emoji: '😔', color: '#f97316' },
  { label: 'Fair', sub: '5 hours', emoji: '😑', color: '#a8a29e' },
  { label: 'Good', sub: '6–7 hours', emoji: '🙂', color: '#eab308' },
  { label: 'Excellent', sub: '7–9 hours', emoji: '😊', color: '#22c55e' },
];

const COPING_CHIPS = [
  'Exercise',
  'Journaling',
  'Meditation',
  'Talking to friends',
  'Music',
  'Watching TV/films',
  'Social media',
  'Eating',
  'Gaming',
  'Reading',
  'Prayer / spirituality',
  'Crying',
  'Working more',
  'Avoiding the issue',
  'Smoking',
  'Alcohol / substances',
];

const SUBSTANCE_OPTIONS = [
  {
    id: 'alcohol',
    label: 'Alcohol',
    emoji: '🍺',
    color: 'bg-amber-50 dark:bg-amber-500/10  border-amber-200 dark:border-amber-500/20',
  },
  {
    id: 'cannabis',
    label: 'Cannabis',
    emoji: '🌿',
    color: 'bg-green-50  dark:bg-green-500/10  border-green-200  dark:border-green-500/20',
  },
  {
    id: 'nicotine',
    label: 'Nicotine',
    emoji: '🚬',
    color: 'bg-gray-50   dark:bg-gray-500/10   border-gray-200   dark:border-gray-500/20',
  },
  {
    id: 'caffeine',
    label: 'Caffeine',
    emoji: '☕',
    color: 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20',
  },
  {
    id: 'rx_only',
    label: 'Prescription only',
    emoji: '💊',
    color: 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20',
  },
  {
    id: 'other',
    label: 'Other',
    emoji: '🧪',
    color: 'bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20',
  },
  {
    id: 'none',
    label: 'None at all',
    emoji: '✋',
    color: 'bg-teal-50   dark:bg-teal-500/10   border-teal-200   dark:border-teal-500/20',
  },
  {
    id: 'skip',
    label: 'Prefer not to say',
    emoji: '🔒',
    color: 'bg-gray-50 dark:bg-gray-500/10 border-gray-200 dark:border-gray-500/20',
  },
];

const MED_OPTIONS = [
  { id: 'antidepressants', label: 'Antidepressants', emoji: '💊' },
  { id: 'anxiolytics', label: 'Anti-anxiety', emoji: '🧘' },
  { id: 'sleeping_aids', label: 'Sleeping aids', emoji: '😴' },
  { id: 'supplements', label: 'Supplements / OTC', emoji: '🌿' },
  { id: 'none', label: 'None', emoji: '✖️' },
  { id: 'skip', label: 'Prefer not to say', emoji: '🔒' },
];

const SYMPTOM_SUGGESTIONS = [
  'Overthinking',
  'Low energy',
  'Mood swings',
  'Social withdrawal',
  'Panic attacks',
  'Feeling numb',
  'Crying spells',
  'Irritability',
  'Concentration issues',
  'Poor appetite',
  'Hopelessness',
  'Sleep issues',
  'Self-doubt',
  'Memory problems',
];

const SELF_DESCRIBE_SUGGESTIONS = [
  'Introvert',
  'Empath',
  'Perfectionist',
  'People-pleaser',
  'Overthinker',
  'Highly sensitive',
  'Anxious',
  'Resilient',
  'Creative',
  'Ambitious',
];

const SESSION_OPTIONS = [
  { id: 'video', label: 'Video call', emoji: '📹', sub: 'Face-to-face online' },
  { id: 'voice', label: 'Voice call', emoji: '📞', sub: 'Audio only, no camera' },
  { id: 'chat', label: 'Text / chat', emoji: '💬', sub: 'Written conversation' },
  { id: 'flexible', label: "I'm flexible", emoji: '✨', sub: 'Whatever works best' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const glassCard =
  'bg-white/70 dark:bg-white/5 border border-[#C8D5E8] dark:border-white/8 backdrop-blur-sm';
const toggle = <T extends string>(arr: T[], val: T): T[] =>
  arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Shared header for every question slide */
function QHeader({
  step,
  onBack,
  total = TOTAL,
}: {
  step: number;
  onBack: () => void;
  total?: number;
}) {
  const pct = Math.round((step / total) * 100);
  return (
    <div className="shrink-0 px-5 pt-5 pb-3">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={onBack}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${glassCard}`}
        >
          <ArrowLeft className="w-4 h-4 text-foreground" />
        </button>
        <span className="text-xs font-bold text-gray-400 dark:text-gray-500 bg-[#E4EBF5] dark:bg-white/5 px-3 py-1 rounded-full">
          {step} of {total}
        </span>
      </div>
      {/* Progress bar */}
      <div className="h-1.5 bg-[#D0DCE8] dark:bg-white/10 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-primary rounded-full"
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

/** Big question heading */
function QTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-2xl font-bold text-[#1a2e4a] dark:text-white font-serif italic leading-tight mb-1 px-5">
      {children}
    </h2>
  );
}

/** Sub-hint */
function QHint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-gray-500 dark:text-gray-400 px-5 mb-5">{children}</p>;
}

/** Continue button */
function ContinueBtn({
  onClick,
  disabled = false,
  label = 'Continue',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:bg-primary-600 active:scale-[0.98] disabled:opacity-40 transition-all flex items-center justify-center gap-2"
    >
      {label} <ArrowRight className="w-4 h-4" />
    </button>
  );
}

/** Chip toggle */
function Chip({
  label,
  selected,
  onToggle,
}: {
  label: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.93 }}
      onClick={onToggle}
      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
        selected
          ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25'
          : `${glassCard} text-gray-600 dark:text-gray-300`
      }`}
    >
      {label}
    </motion.button>
  );
}

// ─── Question Steps ────────────────────────────────────────────────────────────

// Q1 – Goals
function Q1Goals({ data, set, onNext, onBack }: SurveyStepProps) {
  const { goal } = data;
  return (
    <div className="flex flex-col h-full">
      <QHeader step={1} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        <QTitle>What brings you to SORO?</QTitle>
        <QHint>Pick all that apply — be honest, this helps us personalise everything.</QHint>
        <div className="space-y-2.5">
          {GOAL_OPTIONS.map((opt) => {
            const active = goal.includes(opt.id);
            return (
              <motion.button
                key={opt.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => set({ goal: toggle(goal, opt.id) })}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl border transition-all ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                    : `${glassCard} text-foreground`
                }`}
              >
                <span className="text-xl shrink-0">{opt.emoji}</span>
                <span className="flex-1 text-sm font-semibold text-left">{opt.label}</span>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                    active ? 'border-white bg-white/30' : 'border-[#C8D5E8] dark:border-white/20'
                  }`}
                >
                  {active && <Check className="w-3 h-3 text-white" />}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={goal.length === 0} />
      </div>
    </div>
  );
}

// Q2 – Current mood (emoji dial)
function Q2Mood({ data, set, onNext, onBack }: SurveyStepProps) {
  const mood = data.mood as number; // 1-5
  const meta = MOOD_META[mood - 1];
  return (
    <div className="flex flex-col h-full">
      <QHeader step={2} onBack={onBack} />
      <div className="flex-1 flex flex-col items-center justify-center px-5 gap-6">
        <QTitle>How are you feeling right now?</QTitle>
        <QHint>Tap the emoji that feels most like you today.</QHint>

        {/* Big animated emoji */}
        <motion.div
          key={mood}
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 14, stiffness: 280 }}
          className="text-7xl select-none"
        >
          {meta.emoji}
        </motion.div>

        <motion.p
          key={`lbl-${mood}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm font-bold text-foreground"
        >
          I feel <span style={{ color: meta.color }}>{meta.label}</span>
        </motion.p>

        {/* Dial row */}
        <div className="flex items-center gap-3">
          {MOOD_META.map((m, i) => {
            const v = i + 1;
            const active = v === mood;
            return (
              <motion.button
                key={v}
                whileTap={{ scale: 0.85 }}
                onClick={() => set({ mood: v })}
                className={`transition-all duration-200 rounded-full flex items-center justify-center ${
                  active ? 'w-16 h-16 text-4xl shadow-xl' : 'w-11 h-11 text-2xl opacity-50'
                }`}
                style={
                  active ? { background: `${meta.color}22`, border: `2px solid ${meta.color}` } : {}
                }
              >
                {m.emoji}
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} />
      </div>
    </div>
  );
}

// Q3 – Stress level (number scroller)
function Q3Stress({ data, set, onNext, onBack }: SurveyStepProps) {
  const val = data.stressLevel as number;
  const labels = [
    'Completely calm',
    'Very relaxed',
    'Relaxed',
    'Slightly calm',
    'Mild tension',
    'Noticeable stress',
    'Significant stress',
    'High stress',
    'Very stressed',
    'Extremely stressed',
  ];
  const color = val <= 3 ? '#22c55e' : val <= 6 ? '#eab308' : val <= 8 ? '#f97316' : '#ef4444';
  return (
    <div className="flex flex-col h-full">
      <QHeader step={3} onBack={onBack} />
      <div className="flex-1 flex flex-col items-center justify-center px-5 gap-5">
        <QTitle>How stressed are you right now?</QTitle>
        <QHint>Slide to rate from 1 (calm) to 10 (extremely stressed).</QHint>

        {/* Big number */}
        <motion.div
          key={val}
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 12 }}
          className="text-[96px] font-black font-serif leading-none"
          style={{ color }}
        >
          {val}
        </motion.div>

        <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 text-center">
          {labels[val - 1]}
        </p>

        {/* Number pills */}
        <div className={`flex items-center gap-1.5 px-4 py-3 rounded-full ${glassCard}`}>
          {Array.from({ length: 10 }, (_, i) => {
            const n = i + 1;
            const active = n === val;
            return (
              <motion.button
                key={n}
                whileTap={{ scale: 0.85 }}
                onClick={() => set({ stressLevel: n })}
                className={`w-8 h-8 rounded-full text-xs font-bold transition-all ${
                  active
                    ? 'text-white shadow-md'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-[#D0DCE8] dark:hover:bg-white/5'
                }`}
                style={active ? { background: color } : {}}
              >
                {n}
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} />
      </div>
    </div>
  );
}

// Q4 – Sleep quality (vertical scroller)
function Q4Sleep({ data, set, onNext, onBack }: SurveyStepProps) {
  const idx = data.sleepQuality as number; // 0 = Worst, 4 = Excellent
  return (
    <div className="flex flex-col h-full">
      <QHeader step={4} onBack={onBack} />
      <div className="flex-1 flex flex-col px-5 gap-4">
        <QTitle>How has your sleep been?</QTitle>
        <QHint>Scroll through or tap to select your typical sleep quality.</QHint>

        {/* Vertical list with highlight */}
        <div className="flex-1 flex flex-col justify-center gap-2">
          {[...SLEEP_OPTIONS].reverse().map((s, ri) => {
            const realIdx = SLEEP_OPTIONS.length - 1 - ri;
            const active = realIdx === idx;
            return (
              <motion.button
                key={s.label}
                whileTap={{ scale: 0.97 }}
                onClick={() => set({ sleepQuality: realIdx })}
                className={`flex items-center gap-4 px-5 py-4 rounded-2xl border transition-all ${
                  active ? 'shadow-lg' : glassCard
                }`}
                style={active ? { background: `${s.color}22`, borderColor: s.color } : {}}
              >
                <span className="text-2xl">{s.emoji}</span>
                <div className="flex-1 text-left">
                  <p
                    className={`text-sm font-bold ${active ? 'text-foreground' : 'text-gray-500 dark:text-gray-400'}`}
                  >
                    {s.label}
                  </p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <Moon className="w-3 h-3" />
                    {s.sub}
                  </p>
                </div>
                {active && <Check className="w-4 h-4 shrink-0" style={{ color: s.color }} />}
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} />
      </div>
    </div>
  );
}

// Q5 – Coping styles (chip cloud)
function Q5Coping({ data, set, onNext, onBack }: SurveyStepProps) {
  const { copingStyles } = data;
  return (
    <div className="flex flex-col h-full">
      <QHeader step={5} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        <QTitle>How do you usually cope?</QTitle>
        <QHint>
          Select everything you do when things get tough — even if it&apos;s not always healthy.
        </QHint>
        <div className="flex flex-wrap gap-2 mt-2">
          {COPING_CHIPS.map((chip) => (
            <Chip
              key={chip}
              label={chip}
              selected={copingStyles.includes(chip)}
              onToggle={() => set({ copingStyles: toggle(copingStyles, chip) })}
            />
          ))}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={copingStyles.length === 0} />
      </div>
    </div>
  );
}

// Q6 – Substance use (grid)
function Q6Substances({ data, set, onNext, onBack }: SurveyStepProps) {
  const { substances } = data;
  const toggle_ = (id: string) => {
    if (id === 'none' || id === 'skip') {
      set({ substances: [id] });
      return;
    }
    const filtered = substances.filter((s: string) => s !== 'none' && s !== 'skip');
    set({ substances: toggle(filtered, id) });
  };
  return (
    <div className="flex flex-col h-full">
      <QHeader step={6} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        <QTitle>Do you use any of these substances?</QTitle>
        <QHint>
          No judgment at all — this helps us understand your full picture. 🔒 Confidential.
        </QHint>
        <div className="grid grid-cols-2 gap-3 mt-1">
          {SUBSTANCE_OPTIONS.map((opt) => {
            const active = substances.includes(opt.id);
            return (
              <motion.button
                key={opt.id}
                whileTap={{ scale: 0.96 }}
                onClick={() => toggle_(opt.id)}
                className={`flex flex-col items-start gap-2 p-4 rounded-2xl border-2 transition-all text-left ${
                  active
                    ? 'border-primary bg-primary/8 dark:bg-primary/15'
                    : `${opt.color} border-opacity-80`
                }`}
              >
                <span className="text-2xl">{opt.emoji}</span>
                <span className="text-xs font-bold text-foreground leading-tight">{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={substances.length === 0} />
      </div>
    </div>
  );
}

// Q7 – Previous professional help (Yes / No)
function Q7PrevHelp({ data, set, onNext, onBack }: SurveyStepProps) {
  const val = data.previousHelp;
  return (
    <div className="flex flex-col h-full">
      <QHeader step={7} onBack={onBack} />
      <div className="flex-1 flex flex-col items-center justify-center px-5 gap-6">
        <QTitle>Have you seen a therapist or counsellor before?</QTitle>
        <QHint>Either way is completely fine — we just want to understand your experience.</QHint>

        {/* Big illustration placeholder */}
        <div className="w-40 h-40 rounded-full bg-primary/10 dark:bg-primary/15 flex items-center justify-center">
          <Brain className="w-20 h-20 text-primary/40" strokeWidth={1.2} />
        </div>

        <div className="flex gap-4 w-full">
          {[
            { v: 'yes', label: 'Yes', emoji: '✅' },
            { v: 'no', label: 'No', emoji: '🙅' },
          ].map((opt) => (
            <motion.button
              key={opt.v}
              whileTap={{ scale: 0.94 }}
              onClick={() => set({ previousHelp: opt.v })}
              className={`flex-1 flex flex-col items-center gap-2 py-5 rounded-2xl border-2 font-bold text-sm transition-all ${
                val === opt.v
                  ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/25'
                  : `${glassCard} text-foreground`
              }`}
            >
              <span className="text-2xl">{opt.emoji}</span>
              {opt.label}
            </motion.button>
          ))}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={!val} />
      </div>
    </div>
  );
}

// Q8 – Current medications (grid)
function Q8Meds({ data, set, onNext, onBack }: SurveyStepProps) {
  const { medications } = data;
  const toggle_ = (id: string) => {
    if (id === 'none' || id === 'skip') {
      set({ medications: [id] });
      return;
    }
    const filtered = medications.filter((m: string) => m !== 'none' && m !== 'skip');
    set({ medications: toggle(filtered, id) });
  };
  return (
    <div className="flex flex-col h-full">
      <QHeader step={8} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        <QTitle>Are you taking any medications?</QTitle>
        <QHint>Tick everything that applies — your answers are encrypted and private. 🔒</QHint>
        <div className="grid grid-cols-2 gap-3 mt-1">
          {MED_OPTIONS.map((opt) => {
            const active = medications.includes(opt.id);
            return (
              <motion.button
                key={opt.id}
                whileTap={{ scale: 0.96 }}
                onClick={() => toggle_(opt.id)}
                className={`flex flex-col items-start gap-3 p-5 rounded-2xl border-2 transition-all ${
                  active
                    ? 'bg-primary/10 dark:bg-primary/20 border-primary shadow-sm'
                    : `${glassCard} border-transparent`
                }`}
              >
                <span className="text-2xl">{opt.emoji}</span>
                <span className="text-xs font-bold text-foreground leading-snug">{opt.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={medications.length === 0} />
      </div>
    </div>
  );
}

// Q9 – Symptoms (tag input with suggestions)
function Q9Symptoms({ data, set, onNext, onBack }: SurveyStepProps) {
  const { symptoms } = data;
  const [inputVal, setInputVal] = useState('');

  const addTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean || symptoms.includes(clean) || symptoms.length >= 10) return;
    set({ symptoms: [...symptoms, clean] });
    setInputVal('');
  };
  const removeTag = (tag: string) => set({ symptoms: symptoms.filter((s: string) => s !== tag) });

  return (
    <div className="flex flex-col h-full">
      <QHeader step={9} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        <QTitle>What mental health symptoms do you experience?</QTitle>
        <QHint>Type or tap from the suggestions below. Up to 10.</QHint>

        {/* Tag input box */}
        <div
          className={`rounded-2xl border-2 p-3 mb-4 transition-all ${glassCard} ${symptoms.length > 0 ? 'border-primary/30' : 'border-[#C8D5E8] dark:border-white/10'}`}
        >
          <div className="flex flex-wrap gap-2 mb-2">
            {symptoms.map((tag: string) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-200 text-xs font-semibold rounded-full"
              >
                {tag}
                <button onClick={() => removeTag(tag)}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <input
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addTag(inputVal);
                }
              }}
              placeholder={symptoms.length === 0 ? 'e.g. Overthinking…' : ''}
              className="flex-1 min-w-[100px] bg-transparent text-sm text-foreground placeholder:text-gray-400 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-gray-400">
            <span>Press Enter to add</span>
            <span>{symptoms.length}/10</span>
          </div>
        </div>

        {/* Suggestions */}
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Most common</p>
        <div className="flex flex-wrap gap-2">
          {SYMPTOM_SUGGESTIONS.filter((s) => !symptoms.includes(s)).map((s) => (
            <button
              key={s}
              onClick={() => addTag(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${glassCard} text-gray-600 dark:text-gray-300 hover:border-primary/40 hover:bg-primary/5`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={symptoms.length === 0} />
      </div>
    </div>
  );
}

// Q10 – Self-describe (tag input)
function Q10Self({ data, set, onNext, onBack }: SurveyStepProps) {
  const { selfDescribe } = data;
  const [inputVal, setInputVal] = useState('');
  const addTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean || selfDescribe.includes(clean) || selfDescribe.length >= 10) return;
    set({ selfDescribe: [...selfDescribe, clean] });
    setInputVal('');
  };
  const removeTag = (tag: string) =>
    set({ selfDescribe: selfDescribe.filter((s: string) => s !== tag) });

  return (
    <div className="flex flex-col h-full">
      <QHeader step={10} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        <QTitle>How would you describe yourself?</QTitle>
        <QHint>Your personality gives us context for matching you with the right therapist.</QHint>

        <div
          className={`rounded-2xl border-2 p-3 mb-4 ${glassCard} ${selfDescribe.length > 0 ? 'border-primary/30' : 'border-[#C8D5E8] dark:border-white/10'}`}
        >
          <div className="flex flex-wrap gap-2 mb-2">
            {selfDescribe.map((tag: string) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-200 text-xs font-semibold rounded-full"
              >
                {tag}
                <button onClick={() => removeTag(tag)}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <input
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addTag(inputVal);
                }
              }}
              placeholder={selfDescribe.length === 0 ? 'e.g. Overthinker…' : ''}
              className="flex-1 min-w-[100px] bg-transparent text-sm text-foreground placeholder:text-gray-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-between text-[10px] text-gray-400">
            <span>Press Enter to add</span>
            <span>{selfDescribe.length}/10</span>
          </div>
        </div>

        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Suggestions</p>
        <div className="flex flex-wrap gap-2">
          {SELF_DESCRIBE_SUGGESTIONS.filter((s) => !selfDescribe.includes(s)).map((s) => (
            <button
              key={s}
              onClick={() => addTag(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${glassCard} text-gray-600 dark:text-gray-300 hover:border-primary/40 hover:bg-primary/5`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={selfDescribe.length === 0} />
      </div>
    </div>
  );
}

// Q11 – Age (drum-roll number scroller)
function Q11Age({ data, set, onNext, onBack }: SurveyStepProps) {
  const age = data.age as number;
  const ages = Array.from({ length: 65 }, (_, i) => i + 13); // 13-77

  return (
    <div className="flex flex-col h-full">
      <QHeader step={11} onBack={onBack} />
      <div className="flex-1 flex flex-col items-center justify-center px-5 gap-6">
        <QTitle>How old are you?</QTitle>
        <QHint>We use this to personalise content for your life stage.</QHint>

        {/* Drum scroller */}
        <div className="relative w-full max-w-xs h-60 overflow-hidden">
          {/* Highlight pill */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-16 rounded-2xl bg-primary/10 dark:bg-primary/20 border border-primary/20 pointer-events-none z-10" />
          {/* Fade overlays */}
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#EEF2F8] dark:from-[#00081a] to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#EEF2F8] dark:from-[#00081a] to-transparent z-10 pointer-events-none" />

          <div
            className="flex flex-col items-center gap-0 h-full overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar"
            style={{ paddingTop: '88px', paddingBottom: '88px' }}
          >
            {ages.map((a) => {
              const active = a === age;
              return (
                <button
                  key={a}
                  onClick={() => set({ age: a })}
                  className={`shrink-0 h-16 flex items-center justify-center snap-center w-full transition-all ${
                    active
                      ? 'text-5xl font-black text-primary'
                      : 'text-2xl text-gray-400 dark:text-gray-600'
                  }`}
                >
                  {a}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => set({ age: Math.max(13, age - 1) })}
            className={`w-12 h-12 rounded-full flex items-center justify-center ${glassCard}`}
          >
            <ChevronDown className="w-5 h-5 text-foreground" />
          </button>
          <div className={`px-8 py-3 rounded-2xl ${glassCard} text-center`}>
            <span className="text-2xl font-black text-primary">{age}</span>
            <p className="text-[10px] text-gray-400 mt-0.5">years old</p>
          </div>
          <button
            onClick={() => set({ age: Math.min(77, age + 1) })}
            className={`w-12 h-12 rounded-full flex items-center justify-center ${glassCard}`}
          >
            <ChevronUp className="w-5 h-5 text-foreground" />
          </button>
        </div>
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} />
      </div>
    </div>
  );
}

// Q12 – Session preference
function Q12SessionType({ data, set, onNext, onBack }: SurveyStepProps) {
  const val = data.sessionType;
  return (
    <div className="flex flex-col h-full">
      <QHeader step={12} onBack={onBack} />
      <div className="flex-1 flex flex-col px-5 justify-center gap-4">
        <QTitle>How do you prefer to connect with a therapist?</QTitle>
        <QHint>We&apos;ll try to match you with someone who offers this.</QHint>
        {SESSION_OPTIONS.map((opt) => {
          const active = val === opt.id;
          return (
            <motion.button
              key={opt.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => set({ sessionType: opt.id })}
              className={`flex items-center gap-4 px-5 py-4 rounded-2xl border-2 transition-all ${
                active
                  ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20'
                  : `${glassCard} text-foreground`
              }`}
            >
              <span className="text-2xl">{opt.emoji}</span>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold">{opt.label}</p>
                <p className={`text-xs mt-0.5 ${active ? 'text-white/70' : 'text-gray-400'}`}>
                  {opt.sub}
                </p>
              </div>
              {active && <Check className="w-5 h-5 text-white shrink-0" />}
            </motion.button>
          );
        })}
      </div>
      <div className="shrink-0 px-5 pb-6 pt-3">
        <ContinueBtn onClick={onNext} disabled={!val} label="Finish →" />
      </div>
    </div>
  );
}

// ─── Consent screen ────────────────────────────────────────────────────────────
function ConsentScreen({ onAccept }: { onAccept: () => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex flex-col h-full px-5">
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        {/* Shield icon */}
        <div className="w-20 h-20 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
          <Shield className="w-10 h-10 text-primary" />
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground font-serif italic mb-2">
            Before we begin
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            This assessment helps us personalise your SORO experience.
          </p>
        </div>

        {/* Data protection card */}
        <div className={`w-full rounded-2xl p-5 space-y-3 ${glassCard}`}>
          {[
            {
              icon: '🔒',
              title: 'Strictly confidential',
              desc: 'Your answers are encrypted and never shared without explicit consent.',
            },
            {
              icon: '📊',
              title: 'Used for research',
              desc: 'With your permission, anonymised data may contribute to mental health research.',
            },
            {
              icon: '🛡️',
              title: 'Your rights',
              desc: 'You can withdraw data at any time. We follow NDPA, HIPAA-aligned and GDPR best practices.',
            },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="text-xl shrink-0">{item.icon}</span>
              <div>
                <p className="text-sm font-bold text-foreground">{item.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mt-0.5">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Research opt-in */}
        <label className="flex items-start gap-3 cursor-pointer w-full">
          <div
            onClick={() => setChecked((v) => !v)}
            className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
              checked ? 'bg-primary border-primary' : 'border-[#C8D5E8] dark:border-white/20'
            }`}
          >
            {checked && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            I consent to my anonymised data being used for mental health research at SORO. I
            understand I can withdraw this consent at any time.
          </p>
        </label>
      </div>

      <div className="shrink-0 pb-8 pt-3">
        <button
          onClick={onAccept}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:bg-primary-600 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          I understand — let&apos;s start <ArrowRight className="w-4 h-4" />
        </button>
        <p className="text-[10px] text-center text-gray-400 mt-2">Takes about 3–4 minutes</p>
      </div>
    </div>
  );
}

// ─── Result screen ─────────────────────────────────────────────────────────────
function ResultScreen({
  data,
  onDone,
  saving,
}: {
  data: SurveyData;
  onDone: () => void;
  saving: boolean;
}) {
  const moodMeta = MOOD_META[data.mood - 1];
  const sleepOpt = SLEEP_OPTIONS[data.sleepQuality];
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-5 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12 }}
          >
            <div className="text-6xl mb-3">🎉</div>
          </motion.div>
          <h2 className="text-2xl font-bold text-foreground font-serif italic">
            Your snapshot is ready!
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Here&apos;s a quick summary of what you shared.
          </p>
        </div>

        {/* Summary cards */}
        <div className="space-y-3">
          {[
            { label: 'Current mood', value: `${moodMeta.emoji} ${moodMeta.label}` },
            { label: 'Stress level', value: `${data.stressLevel}/10` },
            {
              label: 'Sleep quality',
              value: `${sleepOpt.emoji} ${sleepOpt.label} (${sleepOpt.sub})`,
            },
            {
              label: 'Coping methods',
              value:
                data.copingStyles.slice(0, 3).join(', ') +
                (data.copingStyles.length > 3 ? ` +${data.copingStyles.length - 3} more` : ''),
            },
            { label: 'Previous therapy', value: data.previousHelp === 'yes' ? '✅ Yes' : '🙅 No' },
            {
              label: 'Your goals',
              value: data.goal.map((g) => GOAL_OPTIONS.find((o) => o.id === g)?.label).join(', '),
            },
          ]
            .filter((r) => r.value)
            .map((row) => (
              <div
                key={row.label}
                className={`flex items-start gap-3 p-4 rounded-2xl ${glassCard}`}
              >
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    {row.label}
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-0.5">{row.value}</p>
                </div>
              </div>
            ))}
        </div>

        {/* Research note */}
        <div className="mt-5 p-4 bg-primary/5 dark:bg-primary/10 border border-primary/15 rounded-2xl">
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            🔬 <strong>For research:</strong> Your anonymised responses may be used to improve
            mental health support for Nigerian students. Thank you for contributing to this
            important work.
          </p>
        </div>
      </div>

      <div className="shrink-0 px-5 pb-8 pt-3 space-y-3">
        <button
          onClick={onDone}
          disabled={saving}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:bg-primary-600 active:scale-[0.98] transition-all"
        >
          {saving ? 'Saving assessment…' : 'Find my therapist →'}
        </button>
        <p className="text-[10px] text-center text-gray-400">
          Your data is encrypted · NDPA & GDPR compliant
        </p>
      </div>
    </div>
  );
}

// ─── Root ──────────────────────────────────────────────────────────────────────
type ScreenId = 'consent' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 'result';

// ─── Named export used by SurveyGate ─────────────────────────────────────────
/**
 * Same as AssessmentPage but accepts an `onComplete` callback that replaces
 * the "Find my therapist →" navigation so SurveyGate can intercept and save.
 */
export function AssessmentPageInner({
  onComplete,
}: {
  onComplete?: (data: SurveyData) => Promise<void>;
}) {
  const router = useRouter();
  const [screen, setScreen] = useState<ScreenId>('consent');
  const [data, setData] = useState<SurveyData>(INIT);
  const [saving, setSaving] = useState(false);

  const update = useCallback((patch: Partial<SurveyData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  }, []);

  const next = (cur: number) => setScreen(cur < 12 ? ((cur + 1) as ScreenId) : 'result');
  const back = (cur: number) => setScreen(cur > 1 ? ((cur - 1) as ScreenId) : 'consent');

  const handleDone = async () => {
    if (saving) return;
    setSaving(true);
    try {
      if (onComplete) await onComplete(data);
      else {
        const { hasSurvey } = await surveyAPI.getStatus();
        if (hasSurvey) await surveyAPI.update(surveyPayload(data));
        else await surveyAPI.submit(surveyPayload(data));
        toast.success('Assessment saved');
        router.push('/home');
      }
    } catch {
      if (!onComplete) toast.error('Unable to save your assessment. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const STEPS: Record<number, React.ReactElement> = {
    1: <Q1Goals data={data} set={update} onNext={() => next(1)} onBack={() => back(1)} />,
    2: <Q2Mood data={data} set={update} onNext={() => next(2)} onBack={() => back(2)} />,
    3: <Q3Stress data={data} set={update} onNext={() => next(3)} onBack={() => back(3)} />,
    4: <Q4Sleep data={data} set={update} onNext={() => next(4)} onBack={() => back(4)} />,
    5: <Q5Coping data={data} set={update} onNext={() => next(5)} onBack={() => back(5)} />,
    6: <Q6Substances data={data} set={update} onNext={() => next(6)} onBack={() => back(6)} />,
    7: <Q7PrevHelp data={data} set={update} onNext={() => next(7)} onBack={() => back(7)} />,
    8: <Q8Meds data={data} set={update} onNext={() => next(8)} onBack={() => back(8)} />,
    9: <Q9Symptoms data={data} set={update} onNext={() => next(9)} onBack={() => back(9)} />,
    10: <Q10Self data={data} set={update} onNext={() => next(10)} onBack={() => back(10)} />,
    11: <Q11Age data={data} set={update} onNext={() => next(11)} onBack={() => back(11)} />,
    12: <Q12SessionType data={data} set={update} onNext={() => next(12)} onBack={() => back(12)} />,
  };

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col max-w-sm mx-auto bg-[#EEF2F8] dark:bg-background">
      <AnimatePresence mode="wait">
        <motion.div
          key={String(screen)}
          initial={{ opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -32 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="flex flex-col h-full"
        >
          {screen === 'consent' && <ConsentScreen onAccept={() => setScreen(1)} />}
          {screen === 'result' && <ResultScreen data={data} onDone={handleDone} saving={saving} />}
          {typeof screen === 'number' && STEPS[screen]}
        </motion.div>
      </AnimatePresence>
      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
