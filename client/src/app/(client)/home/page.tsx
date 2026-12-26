'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, CalendarDays, Wind, Footprints, MessageCircle, LifeBuoy } from 'lucide-react';
import { toast } from 'sonner';
import { BookingModal } from '@/components/shared/BookingModal';
import BottomSheet from '@/components/shared/BottomSheet';
import HomeHeader from '@/components/shared/HomeHeader';
import { SideDrawer } from '@/components/shared/SideDrawer';
import { AvatarArt } from '@/components/experience/AvatarArt';
import { DropCarousel } from '@/components/experience/DropCarousel';
import { usePreferences } from '@/components/experience/shared';
import { apiMessage, wellbeingAPI } from '@/lib/api/wellbeing';
import { apiClient } from '@/lib/api/client';
import { useAuthStore } from '@/lib/stores/authStore';
const MOODS = [
  { id: 'neutral', label: 'Neutral', src: '/neutral.svg', color: '#89C4DE' },
  { id: 'disgusted', label: 'Disgusted', src: '/disgusted.svg', color: '#C393D8' },
  { id: 'sad', label: 'Sad', src: '/sad.svg', color: '#EAD068' },
  { id: 'angry', label: 'Angry', src: '/angry.png', color: '#E36666' },
  { id: 'happy', label: 'Happy', src: '/happy.svg', color: '#82D3B8' },
];
const CONTEXTS = [
  'work',
  'study',
  'relationships',
  'money',
  'health',
  'rest',
  'movement',
  'connection',
];
const COPING = [
  {
    title: 'A comfortable breath',
    description: 'Follow a gentle breathing rhythm',
    href: '/tools/breathing',
    icon: Wind,
  },
  {
    title: 'Come back to now',
    description: 'Notice your surroundings, one sense at a time',
    href: '/tools/grounding',
    icon: Footprints,
  },
  {
    title: 'Make room for a thought',
    description: 'Practise noticing without judging',
    href: '/tools/unhook',
    icon: MessageCircle,
  },
  {
    title: 'Talk to someone',
    description: 'Reach actual support or book a professional',
    href: '/help-now',
    icon: LifeBuoy,
  },
];
export default function DashboardHome() {
  const user = useAuthStore((s) => s.user),
    prefs = usePreferences(),
    cache = useQueryClient();
  const [drawer, setDrawer] = useState(false),
    [booking, setBooking] = useState(false),
    [mood, setMood] = useState<(typeof MOODS)[number] | null>(null),
    [step, setStep] = useState<'log' | 'coping'>('log'),
    [intensity, setIntensity] = useState('Medium'),
    [note, setNote] = useState(''),
    [sleep, setSleep] = useState(''),
    [energy, setEnergy] = useState(''),
    [context, setContext] = useState<string[]>([]),
    [busy, setBusy] = useState(false);
  const onboarding = useQuery({
    queryKey: ['assessment-history', user?.id],
    queryFn: async () =>
      (await apiClient.get<{ entries: { kind: string }[] }>('/wellbeing/assessments')).data,
  });
  const garden = useQuery({ queryKey: ['garden', user?.id], queryFn: wellbeingAPI.garden });
  function choose(next: (typeof MOODS)[number]) {
    setMood(next);
    setStep('log');
    setNote('');
    setSleep('');
    setEnergy('');
    setContext([]);
    setIntensity('Medium');
  }
  async function save() {
    if (!mood || busy) return;
    setBusy(true);
    try {
      await apiClient.post('/moods', {
        mood: mood.id,
        intensity,
        note,
        ...(sleep !== '' ? { sleepHours: Number(sleep) } : {}),
        ...(energy ? { energy: Number(energy) } : {}),
        context,
      });
      setStep('coping');
      await cache.invalidateQueries({ queryKey: ['mood-report'] });
      await cache.invalidateQueries({ queryKey: ['garden'] });
      toast.success('Your check-in is saved. Every feeling belongs.');
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <HomeHeader onMenu={() => setDrawer(true)} />
      <SideDrawer isOpen={drawer} onClose={() => setDrawer(false)} user={user} />
      <BookingModal open={booking} onClose={() => setBooking(false)} />
      <div className="experience-page space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">
              A little care, every kind of day
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Hello, {user?.name.split(' ')[0] || 'there'}.
            </h1>
          </div>
          <Link href="/profile" aria-label="My profile" className="hidden sm:block">
            <AvatarArt kind={prefs.data?.avatarKey} className="size-16" />
          </Link>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-6">
            <section className="experience-card">
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-bold">How are you feeling today?</h2>
                {/* <Link
                  className="inline-flex min-h-11 max-w-full items-center rounded-full border border-border bg-secondary px-4 text-sm font-semibold text-primary transition-colors hover:bg-secondary/75"
                  href="/corner"
                >
                  <span className="truncate">Enter {prefs.data?.cornerName || 'my corner'}</span>
                  <ArrowRight size={16} className="ml-2 shrink-0" aria-hidden="true" />
                </Link> */}
              </div>
              <div className="mt-7 flex items-end justify-between gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    className="flex min-w-0 flex-1 flex-col items-center gap-3 rounded-2xl px-0.5 py-2 hover:bg-secondary focus-visible:bg-secondary"
                    onClick={() => choose(m)}
                  >
                    <Image
                      src={m.src}
                      width={58}
                      height={93}
                      alt=""
                      className="h-20 w-auto max-w-full object-contain sm:h-24"
                    />
                    <span className="text-[11px] font-semibold sm:text-sm">{m.label}</span>
                  </button>
                ))}
              </div>
              <p className="mt-5 text-xs leading-5 text-muted-foreground">
                A check-in can be just a feeling. Notes, sleep, energy and context are always
                optional.
              </p>
            </section>
            <section className="blue-banner flex items-center gap-4 p-6 sm:p-8">
              <div className="flex-1">
                <p className="text-xs uppercase tracking-widest text-blue-100">
                  Your own little space
                </p>
                <h2 className="mt-3 text-2xl font-bold">{prefs.data?.cornerName || 'My corner'}</h2>
                <p className="mt-3 text-sm leading-6 text-blue-100">
                  Mood observations, everyday moments, guided tools and a garden that grows with
                  your participation.
                </p>
                <Link
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#0759a9]"
                  href="/corner"
                >
                  Step inside <ArrowRight size={16} />
                </Link>
              </div>
              <AvatarArt kind="sprout" className="playful-decoration w-24 shrink-0 sm:w-32" />
            </section>
            {onboarding.data && !onboarding.data.entries.some((a) => a.kind === 'onboarding') && (
              <section className="experience-card">
                <h2 className="font-bold">Make yourself at home</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Five optional questions to help you choose a starting point. No diagnosis
                  questions or score.
                </p>
                <Link className="experience-button mt-4" href="/survey">
                  A gentle start
                </Link>
                <p className="mt-3 text-xs text-muted-foreground">
                  You can keep using every tool without completing these.
                </p>
              </section>
            )}
          </div>
          <div className="space-y-6">
            <section className="experience-card">
              <div className="flex items-center gap-4">
                <AvatarArt kind="sun" className="w-20 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold">Support is a real option.</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Talk with a professional, at a time that works for you.
                  </p>
                </div>
              </div>
              <button className="experience-button mt-5 w-full" onClick={() => setBooking(true)}>
                <CalendarDays size={18} />
                Book a session
              </button>
              <Link
                href="/sessions"
                className="mt-3 flex min-h-11 items-center justify-center text-sm text-primary underline"
              >
                My sessions
              </Link>
            </section>
            <Link
              href="/corner"
              className="experience-card flex items-center gap-4 hover:border-primary"
            >
              <AvatarArt kind="sprout" className="size-20 shrink-0" />
              <div>
                <h2 className="font-bold">Your garden is waiting</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {garden.data
                    ? `${garden.data.availableWater} water drops ready · ${garden.data.total} moments of care`
                    : 'A small act of care can be enough.'}
                </p>
              </div>
            </Link>

            <Link
              className="experience-card flex items-center justify-between gap-3"
              href="/help-now"
            >
              <div>
                <h2 className="font-semibold">Need someone now?</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Support resources and honest service hours
                </p>
              </div>
              <LifeBuoy className="shrink-0 text-primary" />
            </Link>
          </div>
        </div>
        <DropCarousel />
      </div>
      <BottomSheet
        open={!!mood}
        onClose={() => setMood(null)}
        title={step === 'log' ? 'Your mood check-in' : 'A little next step'}
      >
        <div className="max-h-[70dvh] overflow-y-auto px-5 pb-4 sm:px-7">
          {step === 'log' ? (
            <>
              <div className="flex items-center gap-4">
                <Image src={mood?.src || '/neutral.svg'} width={32} height={52} alt="" />
                <div>
                  <h2 className="text-xl font-bold">{mood?.label} is welcome here.</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tell us only what you feel comfortable sharing.
                  </p>
                </div>
              </div>
              <fieldset className="mt-5">
                <legend className="text-sm font-semibold">How strong is the feeling?</legend>
                <div className="experience-tabs mt-3">
                  {['Low', 'Medium', 'High'].map((v) => (
                    <button
                      key={v}
                      className="experience-tab"
                      aria-pressed={intensity === v}
                      onClick={() => setIntensity(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="mt-5 block text-sm font-semibold" htmlFor="mood-note">
                A note (optional)
              </label>
              <textarea
                id="mood-note"
                rows={3}
                className="experience-input mt-2"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={5001}
                placeholder="What’s contributing to this feeling?"
              />
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold">
                  Sleep, energy & context (optional)
                </summary>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <label className="text-sm">
                    Sleep hours
                    <input
                      className="experience-input mt-2"
                      type="number"
                      min={0}
                      max={24}
                      step={0.5}
                      value={sleep}
                      onChange={(e) => setSleep(e.target.value)}
                    />
                  </label>
                  <label className="text-sm">
                    Energy
                    <select
                      className="experience-input mt-2"
                      value={energy}
                      onChange={(e) => setEnergy(e.target.value)}
                    >
                      <option value="">Not recorded</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}/5{n === 1 ? ' · low' : n === 5 ? ' · high' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="mt-4 text-sm">What has been taking up space?</p>
                <div className="experience-tabs mt-3">
                  {CONTEXTS.map((c) => (
                    <button
                      className="experience-tab capitalize"
                      key={c}
                      aria-pressed={context.includes(c)}
                      onClick={() =>
                        setContext((old) =>
                          old.includes(c)
                            ? old.filter((v) => v !== c)
                            : old.length < 6
                              ? [...old, c]
                              : old,
                        )
                      }
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </details>
              <p className="my-4 text-xs text-muted-foreground">
                Your note is encrypted in storage. Check-ins do not produce a clinical score.
              </p>
              <button
                className="experience-button w-full"
                disabled={busy || (sleep !== '' && (Number(sleep) < 0 || Number(sleep) > 24))}
                onClick={save}
              >
                {busy ? 'Saving…' : 'Save check-in'}
              </button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold">One small next step?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Choose what feels useful. There’s no need to fix the feeling.
              </p>
              <div className="mt-5 space-y-3">
                {COPING.map((c) => (
                  <Link
                    href={c.href}
                    key={c.title}
                    onClick={() => setMood(null)}
                    className="flex min-h-20 items-center gap-4 rounded-2xl border bg-card p-4"
                  >
                    <c.icon className="size-6 shrink-0 text-primary" />
                    <div>
                      <h3 className="text-sm font-semibold">{c.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {c.description}
                      </p>
                    </div>
                    <ArrowRight className="ml-auto size-4 shrink-0" />
                  </Link>
                ))}
              </div>
              <Link
                href="/corner"
                onClick={() => setMood(null)}
                className="experience-button mt-5 w-full"
              >
                Enter {prefs.data?.cornerName || 'my corner'}
              </Link>
              <button className="experience-tab mt-3 w-full" onClick={() => setMood(null)}>
                Done for now
              </button>
            </>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
