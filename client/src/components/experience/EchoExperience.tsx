'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Heart,
  MessageCircle,
  Share2,
  Flag,
  Ban,
  Send,
  DoorOpen,
  ArrowRight,
  Cloud,
  Flame,
  EyeOff,
  Waves,
  Sparkles,
  Moon,
  Trophy,
  Sunrise,
  Sprout,
  BookOpen,
  UsersRound,
  HeartHandshake,
  UserPlus,
  ArrowLeft,
  ChevronDown,
  CirclePlus,
  Filter,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api/client';
import { apiMessage } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { AvatarArt } from './AvatarArt';
import { ExperienceHeader, Loading, QueryError, SupportLink, UrgentHelpDialog } from './shared';
import { ECHO_ROOM_GROUPS as ROOM_GROUPS, ECHO_ROOMS as ROOMS } from '@/lib/echoRooms';
const ROOM_ICONS: Record<string, LucideIcon> = {
  pressure: Cloud,
  burnout: Flame,
  'not-enough': EyeOff,
  silence: Waves,
  rage: Sparkles,
  exhaustion: Moon,
  gratitude: Heart,
  victory: Trophy,
  hope: Sunrise,
  resilience: Sprout,
};
const ECHO_PAGE_SIZE = 10;
type EchoView = 'landing' | 'heavy' | 'light' | 'feed' | 'circles';
type Story = {
  id: string;
  content: string;
  authorName: string;
  authorId: string | null;
  circleId: string | null;
  room: string;
  likeCount: number;
  commentCount: number;
  moderated: boolean;
  createdAt: string;
};
type Comment = {
  id: string;
  content: string;
  username: string;
  authorId?: string;
  createdAt: string;
  moderated?: boolean;
};
type Circle = {
  id: string;
  title: string;
  description: string;
  capacity: number;
  memberCount: number;
  joined: boolean;
  private: boolean;
  owner: boolean;
  canManage: boolean;
  monitoring: string;
};
type CircleInvite = {
  id: string;
  inviter: { alias: string };
  circle: { id: string; title: string; description: string; capacity: number };
};
function StoryCard({ story }: { story: Story }) {
  const cache = useQueryClient(),
    user = useAuthStore((s) => s.user?.id);
  const [commentsOpen, setCommentsOpen] = useState(false),
    [reporting, setReporting] = useState(false),
    [reason, setReason] = useState(''),
    [text, setText] = useState(''),
    [busy, setBusy] = useState(false);
  const commentLoadMoreRef = useRef<HTMLDivElement>(null);
  const identity = useQuery({
    queryKey: ['echo-identity', user],
    queryFn: async () =>
      (await apiClient.get<{ alias: string; id: string }>('/echo/identity')).data,
  });
  const comments = useInfiniteQuery({
    queryKey: ['echo-comments', story.id, user],
    enabled: commentsOpen,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await apiClient.get<{ comments: Comment[]; total: number }>(
        `/echo/story/${story.id}/comments`,
        { params: { page: pageParam, limit: ECHO_PAGE_SIZE } },
      );
      return { ...response.data, page: pageParam };
    },
    getNextPageParam: (lastPage) =>
      lastPage.page * ECHO_PAGE_SIZE < lastPage.total ? lastPage.page + 1 : undefined,
  });
  const {
    fetchNextPage: fetchMoreComments,
    hasNextPage: hasMoreComments,
    isFetchingNextPage: isFetchingMoreComments,
    isFetchNextPageError: failedToLoadMoreComments,
  } = comments;
  useEffect(() => {
    const target = commentLoadMoreRef.current;
    if (
      !commentsOpen ||
      !target ||
      !hasMoreComments ||
      isFetchingMoreComments ||
      failedToLoadMoreComments
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void fetchMoreComments();
      },
      { rootMargin: '240px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [
    commentsOpen,
    failedToLoadMoreComments,
    fetchMoreComments,
    hasMoreComments,
    isFetchingMoreComments,
  ]);
  async function invalidate() {
    await cache.invalidateQueries({ queryKey: ['echoes'] });
  }
  async function like() {
    setBusy(true);
    try {
      await apiClient.post('/echo/like', { storyId: story.id });
      await invalidate();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function comment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await apiClient.post<{ message: string }>('/echo/comment', {
        storyId: story.id,
        content: text,
        username: identity.data?.alias || 'Community member',
      });
      setText('');
      toast.success(r.data.message);
      await cache.invalidateQueries({ queryKey: ['echo-comments', story.id] });
      await invalidate();
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function share() {
    try {
      const url = `${window.location.origin}/echoes/story/${story.id}`;
      await navigator.clipboard.writeText(url);
      await apiClient.post('/echo/track-share', { storyId: story.id, platform: 'copy' });
      toast.success(
        'Story link copied. Readers need a Soro account; only visible stories can be opened.',
      );
    } catch (e) {
      toast.error(apiMessage(e, 'Could not copy the link. Please try again.'));
    }
  }
  async function report(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await apiClient.post<{ message: string }>('/echo/report', {
        storyId: story.id,
        reason,
      });
      toast.success(r.data.message);
      setReporting(false);
      setReason('');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function block() {
    if (!story.authorId) return;
    setBusy(true);
    try {
      await apiClient.post(`/echo/blocks/${story.authorId}`);
      toast.success('This author is blocked. Manage blocks in your profile.');
      await invalidate();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="experience-card echo-post">
      <div className="flex items-center gap-3">
        <AvatarArt
          kind={['moon', 'cloud', 'sprout'][story.id.charCodeAt(0) % 3]}
          className="size-12 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{story.authorName}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {new Date(story.createdAt).toLocaleDateString()}
          </p>
        </div>
        <span className="rounded-full bg-secondary px-3 py-1.5 text-xs capitalize">
          {story.room.replaceAll('-', ' ')}
        </span>
      </div>
      <p className="my-5 whitespace-pre-wrap break-words text-[15px] leading-7">{story.content}</p>
      <div className="flex flex-wrap gap-2">
        <button
          className="experience-tab flex items-center gap-2"
          aria-label="Send or remove a kind reaction"
          disabled={busy}
          onClick={like}
        >
          <Heart size={17} />
          {story.likeCount}
        </button>
        <button
          className="experience-tab flex items-center gap-2"
          aria-expanded={commentsOpen}
          onClick={() => setCommentsOpen((v) => !v)}
        >
          <MessageCircle size={17} />
          {story.commentCount}
        </button>
        {!story.circleId && (
          <button className="experience-tab" aria-label="Copy story link" onClick={share}>
            <Share2 size={17} />
          </button>
        )}
        <button
          className="experience-tab"
          aria-label="Report story"
          onClick={() => setReporting((v) => !v)}
        >
          <Flag size={17} />
        </button>
        {story.authorId && story.authorId !== identity.data?.id && (
          <button
            className="experience-tab"
            aria-label="Block author"
            disabled={busy}
            onClick={block}
          >
            <Ban size={17} />
          </button>
        )}
      </div>
      {reporting && (
        <form onSubmit={report} className="mt-5 rounded-2xl bg-secondary p-4">
          <label htmlFor={`report-${story.id}`} className="text-sm font-semibold">
            What should a reviewer know?
          </label>
          <textarea
            id={`report-${story.id}`}
            className="experience-input mt-2"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            required
          />
          <button className="experience-button mt-3" disabled={busy}>
            Submit report
          </button>
          <p className="mt-2 text-xs text-muted-foreground">
            Reports go to staff review. You can also block an author.
          </p>
        </form>
      )}
      {commentsOpen && (
        <div className="mt-5 border-t pt-4">
          {comments.isPending && <Loading />}
          {comments.isError && <QueryError retry={comments.refetch} />}
          <ul className="space-y-3">
            {comments.data?.pages
              .flatMap((page) => page.comments)
              .map((c) => (
                <li key={c.id} className="rounded-2xl bg-secondary p-4">
                  <p className="text-xs font-semibold text-muted-foreground">{c.username}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{c.content}</p>
                </li>
              ))}
          </ul>
          {hasMoreComments && !failedToLoadMoreComments && (
            <div ref={commentLoadMoreRef} className="h-px" aria-hidden="true" />
          )}
          {isFetchingMoreComments && (
            <p role="status" className="py-3 text-center text-sm text-muted-foreground">
              Loading more replies…
            </p>
          )}
          {failedToLoadMoreComments && (
            <button
              className="experience-tab mt-3"
              onClick={() => void fetchMoreComments()}
              disabled={isFetchingMoreComments}
            >
              Try loading more replies
            </button>
          )}
          <form onSubmit={comment} className="mt-4 flex items-end gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">A kind reply</span>
              <textarea
                className="experience-input"
                aria-label="A kind reply"
                placeholder="Reply with care, without diagnosing or prescribing…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                minLength={3}
                maxLength={1000}
                rows={2}
              />
            </label>
            <button
              className="experience-button px-4"
              aria-label="Send comment"
              disabled={busy || text.trim().length < 3}
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

function EchoHub() {
  return (
    <section className="echo-hub-page" aria-labelledby="echo-hub-title">
      <header className="echo-hub-header">
        <Link href="/home" className="echo-hub-icon" aria-label="Back home">
          <ArrowLeft size={20} />
        </Link>
        <span className="echo-hub-brand">
          SORO <i /> ECHOES
        </span>
        <UrgentHelpDialog className="echo-hub-icon" label="Get urgent support">
          <HeartHandshake size={20} />
        </UrgentHelpDialog>
      </header>

      <div className="echo-hub-copy">
        <p className="echo-hub-eyebrow">
          <span /> A space to be heard
        </p>
        <h1 id="echo-hub-title">Welcome to Echoes</h1>
        <p>Find the room that meets you here.</p>
      </div>

      <div className="echo-hub-doors">
        <Link href="/echoes/heavy" className="echo-hub-door echo-hub-door--heavy">
          <span className="echo-hub-door__orb" aria-hidden="true">
            <Moon size={24} />
          </span>
          <span className="echo-hub-door__copy">
            <span className="echo-hub-door__label">HEAVY ROOM</span>
            <strong>Let it out</strong>
            <span>For what weighs on you</span>
          </span>
          <ArrowRight className="echo-hub-door__arrow" size={21} />
        </Link>
        <Link href="/echoes/light" className="echo-hub-door echo-hub-door--light">
          <span className="echo-hub-door__orb" aria-hidden="true">
            <Sunrise size={25} />
          </span>
          <span className="echo-hub-door__copy">
            <span className="echo-hub-door__label">LIGHT ROOM</span>
            <strong>Notice the good</strong>
            <span>For hope and small wins</span>
          </span>
          <ArrowRight className="echo-hub-door__arrow" size={21} />
        </Link>
      </div>

      <nav className="echo-hub-footer" aria-label="More Echoes">
        <Link href="/echoes/feed" className="echo-hub-read">
          <BookOpen size={18} /> Read all echoes <ArrowRight size={17} />
        </Link>
        <Link href="/echoes/circles" className="echo-hub-circles">
          <UsersRound size={17} /> Circles
        </Link>
      </nav>
      <span className="echo-hub-orbit echo-hub-orbit--one" aria-hidden="true" />
      <span className="echo-hub-orbit echo-hub-orbit--two" aria-hidden="true" />
    </section>
  );
}

function EchoGroupPage({ groupKey }: { groupKey: 'heavy' | 'light' }) {
  const group = ROOM_GROUPS.find((item) => item.key === groupKey)!;
  const otherKey = groupKey === 'heavy' ? 'light' : 'heavy';
  const otherLabel = groupKey === 'heavy' ? 'Light Room' : 'Heavy Room';
  const GroupIcon = groupKey === 'heavy' ? Moon : Sunrise;

  return (
    <section className={`experience-page echo-world echo-world--${groupKey}`}>
      <header className="echo-world-header">
        <Link href="/echoes" className="experience-tab echo-world-back">
          <ArrowLeft size={17} /> Echoes
        </Link>
        <div className="flex items-center gap-2">
          <UrgentHelpDialog className="echo-world-help" label="Get urgent support">
            <HeartHandshake size={18} />
          </UrgentHelpDialog>
          <Link href={`/echoes/${otherKey}`} className="echo-world-switch">
            {otherLabel} <ArrowRight size={15} />
          </Link>
        </div>
      </header>
      <div className="echo-world-intro">
        <span className="echo-world-mark">
          <GroupIcon size={22} />
        </span>
        <div>
          <p className="echo-world-kicker">
            {groupKey === 'heavy' ? 'A place to unload' : 'A place to notice'}
          </p>
          <h1>{group.title}</h1>
          <p>{group.description}</p>
        </div>
      </div>
      <div className={`echo-world-grid echo-world-grid--${groupKey}`}>
        {group.rooms.map(([id, label], index) => {
          const RoomIcon = ROOM_ICONS[id] ?? DoorOpen;
          return (
            <Link href={`/echoes/${id}`} key={id} className="echo-room-tile">
              <span className="echo-room-tile__icon">
                <RoomIcon size={21} />
              </span>
              <span className="echo-room-tile__name">{label}</span>
              <span className="echo-room-tile__enter">
                Enter <ArrowRight size={14} />
              </span>
              <span className="echo-room-tile__index">{String(index + 1).padStart(2, '0')}</span>
            </Link>
          );
        })}
      </div>
      <nav className="echo-world-footer" aria-label="Echoes navigation">
        <Link href="/echoes/feed">
          <BookOpen size={16} /> Read all echoes
        </Link>
        <Link href="/echoes/circles">
          <UsersRound size={16} /> Circles
        </Link>
      </nav>
    </section>
  );
}

export function EchoExperience({
  room,
  storyId,
  circleId,
  view = 'landing',
}: {
  room?: string;
  storyId?: string;
  circleId?: string;
  view?: EchoView;
}) {
  const user = useAuthStore((s) => s.user?.id),
    cache = useQueryClient();
  const [feedFilter, setFeedFilter] = useState('all'),
    [circleWriting, setCircleWriting] = useState(false),
    [circleText, setCircleText] = useState(''),
    [selectedRoom, setSelectedRoom] = useState(room || 'hope'),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(''),
    [circleTitle, setCircleTitle] = useState(''),
    [circleDescription, setCircleDescription] = useState(''),
    [circleCapacity, setCircleCapacity] = useState(8),
    [inviteTarget, setInviteTarget] = useState('');
  const activeTab = view === 'circles' ? 'Circles' : 'Home';
  const identity = useQuery({
    queryKey: ['echo-identity', user],
    enabled: view === 'circles' || !!circleId,
    queryFn: async () =>
      (await apiClient.get<{ alias: string; id: string }>('/echo/identity')).data,
  });
  const activeRoom = ROOMS.find(([id]) => id === room);
  const activeRoomGroup = ROOM_GROUPS.find((group) => group.rooms.some(([id]) => id === room));
  const feedRoom =
    view === 'feed' && feedFilter !== 'all' && feedFilter !== 'heavy' && feedFilter !== 'light'
      ? feedFilter
      : undefined;
  const feedRoomGroup =
    view === 'feed' && (feedFilter === 'heavy' || feedFilter === 'light') ? feedFilter : undefined;
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const storyQuery = useQuery({
    queryKey: ['echoes', user, 'story', storyId],
    enabled: !!storyId,
    queryFn: async () => (await apiClient.get<Story>(`/echo/story/${storyId}`)).data,
  });
  const q = useInfiniteQuery({
    queryKey: ['echoes', user, room, circleId, feedFilter],
    enabled: !storyId && (view === 'feed' || !!room || !!circleId),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<{
          echoes: Story[];
          pagination: { total: number; page: number; pages: number };
        }>(
          circleId
            ? `/echo/circles/${circleId}/stories`
            : room
              ? `/echo/room/${room}`
              : '/echo/search',
          {
            params: {
              page: pageParam,
              limit: ECHO_PAGE_SIZE,
              ...(feedRoom ? { room: feedRoom } : {}),
              ...(feedRoomGroup ? { roomGroup: feedRoomGroup } : {}),
            },
          },
        )
      ).data,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.pages
        ? lastPage.pagination.page + 1
        : undefined,
  });
  const { fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = q;
  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void fetchNextPage();
      },
      { rootMargin: '480px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchNextPageError, isFetchingNextPage]);
  const circles = useQuery({
    queryKey: ['echo-circles', user],
    enabled: view === 'circles' || !!circleId,
    queryFn: async () => (await apiClient.get<{ circles: Circle[] }>('/echo/circles')).data,
  });
  const circleInvites = useQuery({
    queryKey: ['echo-circle-invites', user],
    enabled: view === 'circles' || !!circleId,
    queryFn: async () =>
      (await apiClient.get<{ invites: CircleInvite[] }>('/echo/circle-invites')).data,
  });
  const activeCircle = circles.data?.circles.find((c) => c.id === circleId);
  const members = useQuery({
    queryKey: ['echo-members', user, circleId],
    enabled: !!circleId,
    queryFn: async () =>
      (
        await apiClient.get<{
          members: { role: string; profile: { id: string; alias: string } }[];
        }>(`/echo/circles/${circleId}/members`)
      ).data,
  });
  const buddies = useQuery({
    queryKey: ['echo-buddies', user],
    enabled: view === 'circles' || !!circleId,
    queryFn: async () =>
      (
        await apiClient.get<{
          buddies: {
            id: string;
            status: string;
            incoming: boolean;
            peer: { id: string; alias: string };
          }[];
        }>('/echo/buddies')
      ).data,
  });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!circleId || circleText.trim().length < 10) return;
    setBusy(true);
    try {
      const r = await apiClient.post<{ message: string; echo: Story }>(
        `/echo/circles/${circleId}/stories`,
        {
          content: circleText.trim(),
          room: selectedRoom,
          authorName: identity.data?.alias || 'Community member',
        },
      );
      setNotice(r.data.message);
      setCircleText('');
      setCircleWriting(false);
      await cache.invalidateQueries({ queryKey: ['echoes'] });
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function join(c: Circle) {
    setBusy(true);
    try {
      if (c.joined) await apiClient.delete(`/echo/circles/${c.id}/join`);
      else await apiClient.post(`/echo/circles/${c.id}/join`);
      await cache.invalidateQueries({ queryKey: ['echo-circles'] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function createCircle(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.post('/echo/circles', {
        title: circleTitle.trim(),
        description: circleDescription.trim(),
        capacity: circleCapacity,
      });
      setCircleTitle('');
      setCircleDescription('');
      toast.success('Private circle created');
      await cache.invalidateQueries({ queryKey: ['echo-circles'] });
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function inviteToCircle(e: React.FormEvent) {
    e.preventDefault();
    if (!circleId || !inviteTarget) return;
    setBusy(true);
    try {
      await apiClient.post(`/echo/circles/${circleId}/invites/${inviteTarget}`);
      toast.success('Circle invitation sent');
      setInviteTarget('');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function answerCircleInvite(invite: CircleInvite, accepted: boolean) {
    setBusy(true);
    try {
      await apiClient.put(`/echo/circle-invites/${invite.id}`, { accepted });
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['echo-circle-invites'] }),
        cache.invalidateQueries({ queryKey: ['echo-circles'] }),
      ]);
      if (accepted) toast.success(`Joined ${invite.circle.title}`);
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function buddy(target: string) {
    setBusy(true);
    try {
      await apiClient.post(`/echo/buddies/${target}`);
      toast.success('Request sent. Your circle member can accept or decline.');
      await cache.invalidateQueries({ queryKey: ['echo-buddies'] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function answer(id: string, accepted: boolean) {
    setBusy(true);
    try {
      await apiClient.put(`/echo/buddies/${id}`, { accepted });
      await cache.invalidateQueries({ queryKey: ['echo-buddies'] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    try {
      await apiClient.delete(`/echo/buddies/${id}`);
      await cache.invalidateQueries({ queryKey: ['echo-buddies'] });
    } catch (e) {
      toast.error(apiMessage(e));
    }
  }
  if (view === 'landing' && !room && !storyId && !circleId) return <EchoHub />;
  if (view === 'heavy' || view === 'light') return <EchoGroupPage groupKey={view} />;
  return (
    <div className={`experience-page max-w-5xl ${view === 'feed' ? 'echo-feed-page' : ''}`}>
      <ExperienceHeader
        title={
          circleId
            ? circles.data?.circles.find((c) => c.id === circleId)?.title || 'A small circle'
            : room
              ? `${activeRoom?.[1] || room.replaceAll('-', ' ')} room`
              : view === 'circles'
                ? 'Circles'
                : storyId
                  ? 'An Echo'
                  : view === 'feed'
                    ? 'Read all echoes'
                    : 'Echoes'
        }
        subtitle={
          room || storyId || circleId || view === 'feed' || view === 'circles'
            ? undefined
            : 'Rooms for real life. Stories shared with care.'
        }
        back={
          circleId
            ? '/echoes/circles'
            : view === 'circles'
              ? '/echoes'
              : storyId
                ? '/echoes/feed'
                : view === 'feed'
                  ? '/echoes'
                  : room
                    ? `/echoes/${activeRoomGroup?.key || 'heavy'}`
                    : '/home'
        }
      />
      {view === 'feed' && (
        <div className="echo-feed-toolbar">
          <details className="echo-feed-filter">
            <summary>
              <Filter size={17} /> Filter <ChevronDown size={15} />
            </summary>
            <label>
              <span>Show</span>
              <select
                value={feedFilter}
                onChange={(event) => {
                  setFeedFilter(event.target.value);
                }}
              >
                <option value="all">All echoes</option>
                <option value="heavy">Heavy rooms</option>
                <option value="light">Light rooms</option>
                {ROOMS.map(([id, label]) => (
                  <option value={id} key={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </details>
          <div className="flex gap-2">
            <Link href="/echoes/circles" className="experience-tab inline-flex items-center gap-2">
              <CirclePlus size={16} /> Circles
            </Link>
            <Link href="/echoes/share" className="experience-button">
              Share <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}
      {circleId && !storyId && (
        <div className="blue-banner mb-6 flex flex-wrap items-center justify-between gap-5 p-6 sm:p-8">
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-[.18em] text-blue-100">
              A small, shared space
            </p>
            <h2 className="mt-2 text-xl font-bold sm:text-2xl">Add a story for your circle</h2>
            <p className="mt-2 text-sm leading-6 text-blue-100">
              Circle stories go to review before members can see them.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#0759a9] transition hover:-translate-y-0.5 hover:bg-blue-50"
            onClick={() => setCircleWriting((value) => !value)}
          >
            {circleWriting ? 'Close composer' : 'Write a story'}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {room && !storyId && !circleId && activeRoom && (
        <section
          className={`echo-room-intro echo-room-intro--${activeRoomGroup?.key || 'heavy'} mb-6`}
          aria-labelledby="echo-room-title"
        >
          <div className="echo-room-intro__art" aria-hidden="true">
            <DoorOpen size={31} />
            <span className="echo-room-intro__glow" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">
              {activeRoomGroup?.title || 'Echoes'}
            </p>
            <h2 id="echo-room-title" className="mt-1 text-xl font-bold sm:text-2xl">
              {activeRoom[1]}
            </h2>
            <Link
              href={`/echoes/share?room=${encodeURIComponent(room)}`}
              className="experience-button mt-4"
            >
              Share in this room <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <nav className="echo-room-switch" aria-label="Explore another room">
            <Link
              href={`/echoes/${activeRoomGroup?.key || 'heavy'}`}
              className="echo-room-switch__all"
            >
              All {activeRoomGroup?.title || 'rooms'}
            </Link>
            <Link
              href={`/echoes/${activeRoomGroup?.key === 'heavy' ? 'light' : 'heavy'}`}
              className="echo-room-switch__link"
            >
              {activeRoomGroup?.key === 'heavy' ? 'Light Room' : 'Heavy Room'}
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
            <Link href="/echoes/feed" className="echo-room-switch__link">
              Read all
            </Link>
          </nav>
        </section>
      )}
      {view !== 'circles' && (
        <div className="echo-safety-note mb-5">
          Shared with care. Posts are not monitored live.{' '}
          <UrgentHelpDialog
            className="font-semibold text-primary underline underline-offset-2"
            label="Need help now?"
          >
            Need help now?
          </UrgentHelpDialog>
        </div>
      )}
      {notice && (
        <p role="status" className="experience-card mb-5 text-sm">
          {notice}
        </p>
      )}
      {circleWriting && circleId && (
        <form className="experience-card mb-5" onSubmit={submit}>
          <p className="text-sm text-muted-foreground">
            Sharing as <strong>{identity.data?.alias || 'your community pseudonym'}</strong>
          </p>
          <label htmlFor="echo-room" className="mt-4 block text-sm font-semibold">
            Choose a room
          </label>
          <select
            id="echo-room"
            className="experience-input mt-2"
            value={selectedRoom}
            onChange={(e) => setSelectedRoom(e.target.value)}
          >
            {ROOMS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <label htmlFor="circle-echo-content" className="mt-4 block text-sm font-semibold">
            Your moment
          </label>
          <textarea
            id="circle-echo-content"
            className="experience-input mt-2"
            rows={5}
            minLength={10}
            maxLength={2000}
            value={circleText}
            onChange={(e) => setCircleText(e.target.value)}
            placeholder="What would you like to share?"
            required
          />
          <p className="mt-2 text-xs text-muted-foreground">
            {circleText.length}/2000 · Circle stories are reviewed before they are visible.
          </p>
          <button
            className="experience-button mt-4"
            disabled={busy || circleText.trim().length < 10}
          >
            {busy ? 'Sending for review…' : 'Share with care'}
          </button>
        </form>
      )}
      {activeTab === 'Home' && (
        <>
          {view !== 'feed' && (
            <h2 className="mb-4 text-lg font-bold">
              {room ? `${activeRoom?.[1] || 'Room'} stories` : circleId ? 'Circle feed' : 'Echo'}
            </h2>
          )}
          {(storyId ? storyQuery.isPending : q.isPending) && <Loading />}
          {(storyId ? storyQuery.isError : q.isError) && (
            <QueryError retry={storyId ? storyQuery.refetch : q.refetch} />
          )}
          {(storyId ? !!storyQuery.data : !!q.data) &&
          (storyId ? !storyQuery.data : !q.data?.pages.some((page) => page.echoes.length)) ? (
            <div className="experience-card text-center">
              <AvatarArt kind="wave" className="mx-auto w-24" />
              <p className="mt-4 text-muted-foreground">A quiet space, ready for a kind story.</p>
            </div>
          ) : (
            <div className={view === 'feed' ? 'echo-feed-list' : 'space-y-4'}>
              {(storyId
                ? storyQuery.data
                  ? [storyQuery.data]
                  : []
                : q.data?.pages.flatMap((page) => page.echoes) || []
              ).map((s) => (
                <StoryCard key={s.id} story={s} />
              ))}
            </div>
          )}
          {!storyId && q.hasNextPage && !q.isFetchNextPageError && (
            <div ref={loadMoreRef} className="h-px" aria-hidden="true" />
          )}
          {!storyId && q.isFetchingNextPage && (
            <p role="status" className="py-4 text-center text-sm text-muted-foreground">
              Loading more stories…
            </p>
          )}
          {!storyId && q.isFetchNextPageError && (
            <div className="my-4 text-center">
              <button
                className="experience-tab"
                onClick={() => void q.fetchNextPage()}
                disabled={q.isFetchingNextPage}
              >
                Try loading more
              </button>
            </div>
          )}
        </>
      )}
      {view === 'circles' && !circleId && (
        <div className="space-y-5">
          {circleInvites.data?.invites.length ? (
            <section className="experience-card">
              <h2 className="text-lg font-bold">Invitations</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {circleInvites.data.invites.map((invite) => (
                  <li className="rounded-2xl border p-4" key={invite.id}>
                    <p className="font-semibold">{invite.circle.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Invited by {invite.inviter.alias}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        className="experience-button"
                        disabled={busy}
                        onClick={() => answerCircleInvite(invite, true)}
                      >
                        Join
                      </button>
                      <button
                        className="experience-tab"
                        disabled={busy}
                        onClick={() => answerCircleInvite(invite, false)}
                      >
                        Decline
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <form className="experience-card" onSubmit={createCircle}>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
                <UserPlus size={19} />
              </span>
              <div>
                <h2 className="text-lg font-bold">Create a private circle</h2>
                <p className="text-sm text-muted-foreground">
                  Invite accepted buddies. Up to 12 people.
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <input
                className="experience-input"
                aria-label="Circle name"
                placeholder="Circle name"
                minLength={3}
                maxLength={80}
                value={circleTitle}
                onChange={(e) => setCircleTitle(e.target.value)}
                required
              />
              <select
                className="experience-input"
                aria-label="Circle size"
                value={circleCapacity}
                onChange={(e) => setCircleCapacity(Number(e.target.value))}
              >
                {[4, 6, 8, 12].map((size) => (
                  <option key={size} value={size}>
                    Up to {size}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              className="experience-input mt-3"
              aria-label="Circle description"
              placeholder="What brings the group together?"
              minLength={10}
              maxLength={400}
              rows={2}
              value={circleDescription}
              onChange={(e) => setCircleDescription(e.target.value)}
              required
            />
            <button
              className="experience-button mt-3"
              disabled={
                busy || circleTitle.trim().length < 3 || circleDescription.trim().length < 10
              }
            >
              {busy ? 'Creating…' : 'Create circle'}
            </button>
          </form>
          {circles.data?.circles.map((c) => (
            <section className="echo-circle-card" key={c.id}>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
                <UsersRound size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold">{c.title}</h2>
                  {c.private && (
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-[.68rem] font-semibold">
                      Private
                    </span>
                  )}
                  {c.owner && (
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-[.68rem] font-semibold">
                      Your circle
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {c.memberCount}/{c.capacity} members · reviewed stories
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {c.joined ? (
                  <>
                    <Link href={`/echoes/circle/${c.id}`} className="experience-button">
                      Open
                    </Link>
                    {!c.owner && (
                      <button className="experience-tab" disabled={busy} onClick={() => join(c)}>
                        Leave
                      </button>
                    )}
                  </>
                ) : (
                  <button className="experience-tab" disabled={busy} onClick={() => join(c)}>
                    Join
                  </button>
                )}
              </div>
            </section>
          ))}
          {circles.isError && <QueryError retry={circles.refetch} />}
        </div>
      )}
      {circleId && (
        <section className="experience-card mt-6">
          <h2 className="text-lg font-bold">Circle members</h2>
          {activeCircle?.canManage && (
            <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={inviteToCircle}>
              <label className="min-w-0 flex-1">
                <span className="sr-only">Invite an accepted buddy</span>
                <select
                  className="experience-input"
                  value={inviteTarget}
                  onChange={(e) => setInviteTarget(e.target.value)}
                  required
                >
                  <option value="">Invite an accepted buddy</option>
                  {buddies.data?.buddies
                    .filter((b) => b.status === 'Accepted')
                    .map((b) => (
                      <option key={b.id} value={b.peer.id}>
                        {b.peer.alias}
                      </option>
                    ))}
                </select>
              </label>
              <button className="experience-button" disabled={busy || !inviteTarget}>
                Invite
              </button>
            </form>
          )}
          <ul className="mt-4 space-y-3">
            {members.data?.members.map((m) => (
              <li key={m.profile.id} className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  {m.profile.alias} · {m.role}
                </span>
                {m.role !== 'moderator' && (
                  <button
                    className="experience-tab"
                    disabled={busy}
                    onClick={() => buddy(m.profile.id)}
                  >
                    Invite as a buddy
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {view === 'circles' && !circleId && (
        <section className="experience-card">
          <h2 className="text-xl font-bold">Buddies</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Mutual connections from shared circles.
          </p>
          <ul className="mt-5 space-y-4">
            {buddies.data?.buddies.map((b) => (
              <li className="rounded-2xl border p-4" key={b.id}>
                <p className="font-semibold">{b.peer.alias}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {b.status === 'Accepted'
                    ? 'Connected — say hello in your shared circle'
                    : b.status}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {b.incoming && b.status === 'Pending' && (
                    <>
                      <button
                        className="experience-button"
                        disabled={busy}
                        onClick={() => answer(b.id, true)}
                      >
                        Accept
                      </button>
                      <button
                        className="experience-tab"
                        disabled={busy}
                        onClick={() => answer(b.id, false)}
                      >
                        Decline
                      </button>
                    </>
                  )}
                  <button className="experience-tab" onClick={() => remove(b.id)}>
                    Remove connection
                  </button>
                </div>
              </li>
            ))}
            {buddies.data && !buddies.data.buddies.length && (
              <li className="text-sm text-muted-foreground">
                No connections yet. Your circle is a good place to start.
              </li>
            )}
          </ul>
          {buddies.isError && <QueryError retry={buddies.refetch} />}
        </section>
      )}
      <SupportLink />
    </div>
  );
}
