'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  BookHeart,
  BookOpenText,
  ChartNoAxesColumnIncreasing,
  Flame,
  Flower2,
  MessageCircleHeart,
  Pencil,
  Paintbrush2,
  Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { AvatarArt } from '@/components/experience/AvatarArt';
import {
  ExperienceHeader,
  Loading,
  QueryError,
  usePreferences,
} from '@/components/experience/shared';
import { useAuthStore } from '@/lib/stores/authStore';
import { apiMessage, wellbeingAPI } from '@/lib/api/wellbeing';

const ROOM_LINKS: {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  tone: 'blue' | 'lavender' | 'mint' | 'sand' | 'rose';
}[] = [
  {
    title: 'AI buddy',
    description: 'Talk it through',
    href: '/safespace',
    icon: MessageCircleHeart,
    tone: 'blue',
  },
  {
    title: 'My journal',
    description: 'Write it your way',
    href: '/corner/journal',
    icon: BookHeart,
    tone: 'lavender',
  },
  {
    title: 'Mood report',
    description: 'Notice your patterns',
    href: '/mood-reports',
    icon: ChartNoAxesColumnIncreasing,
    tone: 'blue',
  },
  {
    title: 'Self-care',
    description: 'Try a guided practice',
    href: '/corner/practices',
    icon: Sparkles,
    tone: 'mint',
  },
  {
    title: 'My garden',
    description: 'Grow at your pace',
    href: '/corner/garden',
    icon: Flower2,
    tone: 'sand',
  },
  {
    title: 'Paint',
    description: 'Make something for you',
    href: '/corner/paint',
    icon: Paintbrush2,
    tone: 'rose',
  },
];

function StreakBadge() {
  const userId = useAuthStore((state) => state.user?.id);
  const challenge = useQuery({
    queryKey: ['daily-challenge', userId],
    queryFn: wellbeingAPI.dailyChallenge,
    enabled: Boolean(userId),
  });
  if (!challenge.data) return null;
  return (
    <Link
      href="/profile"
      className="corner-streak-badge"
      aria-label={`${challenge.data.participationStreak} day reflection streak`}
    >
      <Flame size={18} aria-hidden="true" />
      <span>{challenge.data.participationStreak}</span>
    </Link>
  );
}

function DailyChallengeCard() {
  const userId = useAuthStore((state) => state.user?.id);
  const challenge = useQuery({
    queryKey: ['daily-challenge', userId],
    queryFn: wellbeingAPI.dailyChallenge,
    enabled: Boolean(userId),
  });

  return (
    <Link href="/corner/challenge" className="corner-challenge-card group">
      <div className="corner-challenge-card__copy">
        <div className="flex flex-wrap items-center gap-2">
          <span className="corner-eyebrow">Today’s prompt</span>
          {challenge.data && (
            <span className="corner-challenge-card__counter">
              Prompt {challenge.data.ordinal} of {challenge.data.total}
            </span>
          )}
        </div>
        <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Daily challenge</h2>
        {challenge.isPending ? (
          <p role="status" className="mt-3 text-sm text-blue-100">
            Loading today’s question…
          </p>
        ) : challenge.isError ? (
          <p className="mt-3 text-sm text-blue-100">
            Your question is taking a moment. Tap to retry.
          </p>
        ) : (
          <p className="corner-challenge-card__prompt mt-3">
            {challenge.data?.prompt || 'A gentle question is ready.'}
          </p>
        )}
        <span className="corner-challenge-card__action mt-5">
          {challenge.data?.completed ? 'View your answer' : 'Start'}
          <ArrowRight size={17} aria-hidden="true" />
        </span>
      </div>
      <div className="corner-challenge-card__art" aria-hidden="true">
        <div className="corner-challenge-card__sparkle corner-challenge-card__sparkle--one" />
        <div className="corner-challenge-card__sparkle corner-challenge-card__sparkle--two" />
        <div className="corner-challenge-card__question">?</div>
        <Sparkles className="corner-challenge-card__star" size={28} />
      </div>
    </Link>
  );
}

function RoomTile({ title, description, href, icon: Icon, tone }: (typeof ROOM_LINKS)[number]) {
  return (
    <Link href={href} className="corner-room-tile group" data-tone={tone}>
      <span className="corner-room-tile__icon" aria-hidden="true">
        <Icon size={22} />
      </span>
      <span className="corner-room-tile__arrow" aria-hidden="true">
        <ArrowRight size={18} />
      </span>
      <span className="mt-4 block text-base font-bold sm:text-lg">{title}</span>
      <span className="mt-1 block text-xs text-muted-foreground sm:text-sm">{description}</span>
    </Link>
  );
}

function CornerExperience() {
  const prefs = usePreferences();
  const cache = useQueryClient();
  const catalog = useQuery({ queryKey: ['wellbeing-catalog'], queryFn: wellbeingAPI.catalog });
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const isDefaultName = !prefs.data?.cornerName || prefs.data.cornerName === 'My corner';

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await wellbeingAPI.updatePreferences({ cornerName: name.trim() });
      await cache.invalidateQueries({ queryKey: ['preferences'] });
      setEditing(false);
      toast.success('Your room has a name now.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="experience-page max-w-6xl space-y-5">
      <ExperienceHeader
        title={prefs.data?.cornerName || 'My room'}
        subtitle="A little space for you."
      />

      <section className="corner-welcome">
        <div className="min-w-0 flex-1">
          <p className="corner-eyebrow">Good to see you</p>
          <h2 className="mt-2 text-xl font-bold sm:text-2xl">How are you feeling?</h2>
          <button
            type="button"
            className="corner-rename-button mt-4"
            onClick={() => {
              setEditing((current) => !current);
              setName(isDefaultName ? '' : prefs.data?.cornerName || '');
            }}
          >
            <Pencil size={15} aria-hidden="true" />
            {isDefaultName ? 'Name your room' : 'Rename your room'}
          </button>
        </div>
        <AvatarArt kind={prefs.data?.avatarKey} className="hidden w-28 shrink-0 sm:block" />
      </section>

      {editing && (
        <form onSubmit={save} className="experience-card">
          <label htmlFor="corner-name" className="font-semibold">
            What would you like to call your room?
          </label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id="corner-name"
              className="experience-input min-w-0 flex-1"
              placeholder="TJ’s room"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={40}
              required
            />
            <button className="experience-button w-full sm:w-auto" disabled={busy}>
              {busy ? 'Saving…' : 'Save room name'}
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Only shown in your private space.</p>
        </form>
      )}

      {prefs.isPending ? <Loading /> : prefs.isError ? <QueryError retry={prefs.refetch} /> : null}

      <section aria-labelledby="corner-today-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="corner-today-title" className="text-lg font-bold sm:text-xl">
            Today
          </h2>
          <StreakBadge />
        </div>
        <DailyChallengeCard />
      </section>

      <section aria-labelledby="corner-tools-title">
        <div className="mb-3">
          <h2 id="corner-tools-title" className="text-lg font-bold sm:text-xl">
            Explore your room
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {ROOM_LINKS.map((tile) => (
            <RoomTile key={tile.href} {...tile} />
          ))}
        </div>
      </section>

      <Link href="/survey?stage=progressive" className="corner-checkin-card group">
        <span className="corner-checkin-card__icon" aria-hidden="true">
          <BookOpenText size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Optional check-in</span>
          <span className="mt-1 block text-xs leading-5 text-muted-foreground">
            {catalog.data?.questions.length
              ? `${catalog.data.questions.length} optional questions`
              : 'Add context when you choose.'}
          </span>
        </span>
        <ArrowRight className="shrink-0 text-primary transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
}

export default function CornerPage() {
  return <CornerExperience />;
}
