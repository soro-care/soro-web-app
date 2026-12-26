'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Heart, Info, Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { echoAPI, type EchoRoomSlug } from '@/lib/api/echo';
import { apiClient } from '@/lib/api/client';
import { apiMessage } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { ECHO_ROOM_GROUPS, ECHO_ROOMS, isEchoRoomSlug } from '@/lib/echoRooms';
import { AvatarArt } from './AvatarArt';

const MIN_STORY_LENGTH = 10;
const MAX_STORY_LENGTH = 2000;

function normalizeRoom(value?: string): EchoRoomSlug {
  return value && isEchoRoomSlug(value) ? value : 'hope';
}

export function EchoShareExperience({ initialRoom }: { initialRoom?: string }) {
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.id);
  const [selectedRoom, setSelectedRoom] = useState<EchoRoomSlug>(() => normalizeRoom(initialRoom));
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');

  const identity = useQuery({
    queryKey: ['echo-identity', userId],
    enabled: Boolean(userId),
    queryFn: async () =>
      (await apiClient.get<{ alias: string; id: string }>('/echo/identity')).data,
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedContent = content.trim();
    if (trimmedContent.length < MIN_STORY_LENGTH) {
      setError(`Your story needs at least ${MIN_STORY_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    setError('');
    setReviewMessage('');
    try {
      const result = await echoAPI.shareStory({
        content: trimmedContent,
        authorName: identity.data?.alias || 'Soro member',
        room: selectedRoom,
      });
      toast.success(result.message);

      if (result.echo.moderated) {
        router.push(`/echoes/${selectedRoom}`);
        return;
      }

      setReviewMessage(result.message);
      setContent('');
    } catch (requestError) {
      setError(apiMessage(requestError, 'Your story could not be shared. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="experience-page max-w-3xl">
      <Link href="/echoes" className="echo-share-back">
        <ArrowLeft size={17} aria-hidden="true" />
        <span>Back to Echoes</span>
      </Link>

      <header className="echo-share-heading">
        <span className="echo-share-mark" aria-hidden="true">
          <Heart size={27} fill="currentColor" />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[.17em] text-primary">
          A story shared with care
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Share your story</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
          Your perspective may help someone feel less alone. Choose a room and share only what feels
          right for you.
        </p>
      </header>

      <section className="experience-card echo-share-card" aria-label="Story details">
        <div className="echo-share-identity">
          <AvatarArt kind="wave" className="size-12 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Sharing with your community pseudonym</p>
            <p className="mt-1 truncate font-semibold" aria-live="polite">
              {identity.data?.alias || 'Soro member'}
            </p>
          </div>
          <ShieldCheck className="ml-auto shrink-0 text-primary" size={21} aria-hidden="true" />
        </div>

        <form className="mt-6 space-y-5" onSubmit={submit}>
          <div>
            <label htmlFor="echo-share-room" className="text-sm font-semibold">
              Which room feels right?
            </label>
            <select
              id="echo-share-room"
              className="experience-input mt-2"
              value={selectedRoom}
              onChange={(event) => setSelectedRoom(event.target.value as EchoRoomSlug)}
              disabled={submitting}
            >
              {ECHO_ROOM_GROUPS.map((group) => (
                <optgroup key={group.title} label={group.title}>
                  {group.rooms.map(([slug, label]) => (
                    <option key={slug} value={slug}>
                      {label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-2 text-xs text-muted-foreground">
              {ECHO_ROOMS.find(([slug]) => slug === selectedRoom)?.[2]}
            </p>
          </div>

          <div>
            <label htmlFor="echo-share-content" className="text-sm font-semibold">
              What would you like to share?
            </label>
            <textarea
              id="echo-share-content"
              className="experience-input mt-2 min-h-52 resize-y leading-6"
              rows={8}
              minLength={MIN_STORY_LENGTH}
              maxLength={MAX_STORY_LENGTH}
              placeholder="Start wherever it feels easiest. You can keep names and identifying details out."
              value={content}
              onChange={(event) => {
                setContent(event.target.value);
                if (error) setError('');
              }}
              disabled={submitting}
              required
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>At least {MIN_STORY_LENGTH} characters</span>
              <span
                className={content.length >= MAX_STORY_LENGTH ? 'font-semibold text-primary' : ''}
              >
                {content.length} / {MAX_STORY_LENGTH}
              </span>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          {reviewMessage && (
            <div
              role="status"
              className="rounded-2xl border border-primary/25 bg-secondary p-4 text-sm leading-6"
            >
              <p className="font-semibold">Your story is waiting for review</p>
              <p className="mt-1 text-muted-foreground">{reviewMessage}</p>
              <p className="mt-2 text-muted-foreground">
                It is not visible in the room while review is pending.
              </p>
            </div>
          )}

          <button
            type="submit"
            className="experience-button echo-share-submit w-full"
            disabled={submitting || content.trim().length < MIN_STORY_LENGTH}
          >
            <Send size={17} aria-hidden="true" />
            {submitting ? 'Sharing…' : 'Share with care'}
            {!submitting && <ArrowRight size={17} aria-hidden="true" />}
          </button>
          <p className="text-center text-xs leading-5 text-muted-foreground">
            Your post may be held for review. We’ll show its current status after you submit.
          </p>
        </form>
      </section>

      <aside className="echo-share-guidelines mt-5">
        <div className="echo-share-guidelines__icon" aria-hidden="true">
          <Info size={19} />
        </div>
        <div>
          <h2 className="font-semibold">A few gentle reminders</h2>
          <ul className="mt-2 space-y-1.5 text-sm leading-6 text-muted-foreground">
            <li>Keep identifying details about yourself and other people private.</li>
            <li>Stories are visible to signed-in Soro members once they are approved.</li>
            <li>
              A community pseudonym helps protect your name, but it does not guarantee anonymity.
            </li>
          </ul>
          <Link
            href="/help-now"
            className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4"
          >
            Need support now? Find trusted help
          </Link>
        </div>
      </aside>
    </div>
  );
}
