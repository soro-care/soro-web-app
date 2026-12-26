'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, Plus, Trash2, NotebookPen, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api/client';
import { apiMessage } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { AvatarArt } from '@/components/experience/AvatarArt';
import { QueryError, usePreferences } from '@/components/experience/shared';
import { JournalPanel, MemoryPanel } from '@/components/experience/Writing';
type Message = { id: string; role: 'user' | 'assistant'; content: string; timestamp: string };
type Session = {
  id: string;
  buddyMode?: string;
  messages: Message[];
  pagination: { page: number; limit: number; total: number };
};
type SessionList = {
  sessions: { id: string; title: string }[];
  pagination: { page: number; limit: number; total: number };
};
type Capabilities = { aiEnabled: boolean; dataDestination: string; provider: string };
const MODES = [
  ['listen', 'Listen'],
  ['reflect', 'Help me reflect'],
  ['practise', 'Practise a conversation'],
  ['next', 'Find a next step'],
];
export function SafeSpaceExperience({ embedded = false }: { embedded?: boolean }) {
  const params = useSearchParams();
  const user = useAuthStore((s) => s.user?.id),
    cache = useQueryClient(),
    prefs = usePreferences();
  const caps = useQuery({
    queryKey: ['ai-capabilities'],
    queryFn: async () => (await apiClient.get<Capabilities>('/safespace/capabilities')).data,
  });
  const sessions = useInfiniteQuery({
    queryKey: ['buddy-sessions', user],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<SessionList>('/safespace/sessions', {
          params: { page: pageParam, limit: 20 },
        })
      ).data,
    getNextPageParam: (last) =>
      last.pagination.page * last.pagination.limit < last.pagination.total
        ? last.pagination.page + 1
        : undefined,
  });
  const [tab, setTab] = useState(params.get('tab') === 'journal' ? 'Journal' : 'Buddy'),
    [mode, setMode] = useState('listen'),
    [id, setId] = useState(''),
    [text, setText] = useState(''),
    [busy, setBusy] = useState(false),
    [consent, setConsent] = useState(false),
    [local, setLocal] = useState<Message[]>([]),
    [action, setAction] = useState(''),
    [failure, setFailure] = useState('');
  const chat = useInfiniteQuery({
    queryKey: ['buddy-session', user, id],
    enabled: !!id,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<Session>(`/safespace/sessions/${id}`, {
          params: { page: pageParam, limit: 30 },
        })
      ).data,
    getNextPageParam: (last) =>
      last.pagination.page * last.pagination.limit < last.pagination.total
        ? last.pagination.page + 1
        : undefined,
  });
  const bottom = useRef<HTMLDivElement>(null);
  const messages = chat.data
    ? Array.from(
        new Map(
          [...chat.data.pages]
            .reverse()
            .flatMap((p) => p.messages)
            .map((m) => [m.id, m]),
        ).values(),
      )
    : local;
  const savedSessions = Array.from(
    new Map((sessions.data?.pages.flatMap((p) => p.sessions) || []).map((s) => [s.id, s])).values(),
  );
  const selectedMode = chat.data?.pages[0]?.buddyMode || mode;
  const latestMessageId = messages.at(-1)?.id;
  useEffect(() => {
    bottom.current?.scrollIntoView({
      block: 'nearest',
      behavior: prefs.data?.reducedMotion ? 'instant' : 'smooth',
    });
  }, [latestMessageId, prefs.data?.reducedMotion]);
  async function changeMode(next: string) {
    if (busy) return;
    if (id) {
      try {
        await apiClient.patch(`/safespace/sessions/${id}`, { mode: next });
        await cache.invalidateQueries({ queryKey: ['buddy-session', user, id] });
      } catch (e) {
        toast.error(apiMessage(e));
        return;
      }
    }
    setMode(next);
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setFailure('');
    const content = text.trim();
    let sessionId = id;
    try {
      if (!sessionId) {
        sessionId = (await apiClient.post<Session>('/safespace/sessions', { mode })).data.id;
        setId(sessionId);
      }
      const { message } = (
        await apiClient.post<{ message: Message }>(`/safespace/sessions/${sessionId}/messages`, {
          content,
        })
      ).data;
      setText('');
      setLocal((old) => [...old, message]);
      await cache.invalidateQueries({ queryKey: ['buddy-session', user, sessionId] });
      await cache.invalidateQueries({ queryKey: ['buddy-sessions', user] });
      if (caps.data?.aiEnabled && consent) {
        try {
          await apiClient.post(
            `/safespace/sessions/${sessionId}/reply`,
            { consent: true, messageId: message.id },
            { timeout: 40000 },
          );
          await cache.invalidateQueries({ queryKey: ['buddy-session', user, sessionId] });
          await cache.invalidateQueries({ queryKey: ['garden'] });
        } catch (err) {
          setFailure(apiMessage(err, 'Your message is saved. AI is unavailable right now.'));
        }
      }
    } catch (err) {
      toast.error(apiMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function retry() {
    const target = [...messages].reverse().find((m) => m.role === 'user');
    if (!target || !id) return;
    setBusy(true);
    try {
      await apiClient.post(
        `/safespace/sessions/${id}/reply`,
        { consent: true, messageId: target.id },
        { timeout: 40000 },
      );
      setFailure('');
      await cache.invalidateQueries({ queryKey: ['buddy-session', user, id] });
    } catch (e) {
      setFailure(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!id) return;
    setBusy(true);
    try {
      await apiClient.delete(`/safespace/sessions/${id}`);
      setId('');
      setLocal([]);
      await cache.invalidateQueries({ queryKey: ['buddy-sessions', user] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const actions: Record<string, { label: string; href: string; description: string }> = {
    breathing: {
      label: 'Try a gentle breathing practice',
      href: '/tools/breathing',
      description: 'Open a guided practice. No message is shared.',
    },
    booking: {
      label: 'Explore professional support',
      href: '/sessions',
      description:
        'Open booking options. No appointment will be created until you choose and confirm.',
    },
    community: {
      label: 'Visit Echoes',
      href: '/echoes',
      description:
        'Open the community. This conversation will stay private and will not be posted.',
    },
  };
  return (
    <div
      className={`safe-space-shell flex min-h-0 flex-col bg-background ${embedded ? 'min-h-[72dvh] overflow-hidden rounded-3xl border border-border bg-card' : 'flex-1'}`}
    >
      <header className="safe-space-header shrink-0 border-b bg-card px-4 py-4 sm:px-7">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          {!embedded && <AvatarArt kind="cloud" className="size-12" />}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold">{embedded ? 'AI buddy' : 'Your safe space'}</h1>
            <p className="mt-1 text-xs text-muted-foreground">AI · private by choice</p>
          </div>
          <Link href="/help-now" className="experience-tab">
            Help now
          </Link>
          {!embedded && (
            <Link href="/profile" aria-label="My profile">
              <AvatarArt kind={prefs.data?.avatarKey} className="size-11" />
            </Link>
          )}
        </div>
        <div className="experience-tabs safe-space-tabs mx-auto mt-3 max-w-5xl">
          {['Buddy', 'Journal', 'Memory'].map((t) => (
            <button
              key={t}
              className="experience-tab"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </header>
      {tab === 'Journal' ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">
          <JournalPanel />
        </div>
      ) : tab === 'Memory' ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">
          <MemoryPanel />
        </div>
      ) : (
        <>
          <div className="buddy-options safe-space-options shrink-0 border-b px-4 py-3 sm:px-7">
            <div className="mx-auto max-w-5xl">
              <div className="experience-tabs safe-space-modes">
                {MODES.map(([v, l]) => (
                  <button
                    key={v}
                    className="experience-tab"
                    aria-pressed={selectedMode === v}
                    disabled={busy}
                    onClick={() => changeMode(v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Saved conversations</span>
                  <select
                    aria-label="Saved conversations"
                    className="experience-input text-sm"
                    value={id}
                    disabled={busy}
                    onChange={(e) => {
                      setId(e.target.value);
                      setLocal([]);
                      setFailure('');
                    }}
                  >
                    <option value="">New conversation</option>
                    {savedSessions.map((s, i) => (
                      <option key={s.id} value={s.id}>
                        Reflection {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
                {sessions.hasNextPage && (
                  <button
                    type="button"
                    className="experience-tab text-xs"
                    disabled={sessions.isFetchingNextPage || busy}
                    onClick={() => sessions.fetchNextPage()}
                  >
                    Older conversations
                  </button>
                )}
                <button
                  aria-label="New conversation"
                  className="experience-tab"
                  disabled={busy}
                  onClick={() => {
                    setId('');
                    setLocal([]);
                    setFailure('');
                  }}
                >
                  <Plus size={18} />
                </button>
                {id && (
                  <button
                    aria-label="Delete this conversation"
                    className="experience-tab text-destructive"
                    disabled={busy}
                    onClick={remove}
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">
            <div className="safe-space-thread mx-auto max-w-3xl space-y-4">
              {chat.hasNextPage && (
                <button
                  className="experience-tab"
                  disabled={chat.isFetchingNextPage}
                  onClick={() => chat.fetchNextPage()}
                >
                  Load earlier messages
                </button>
              )}
              {!messages.length && (!id || !chat.isPending) && (
                <div className="safe-space-empty py-5 text-center">
                  <AvatarArt kind="cloud" className="mx-auto w-20" />
                  <h2 className="mt-3 text-xl font-bold">What’s on your mind?</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                    Soro AI is a reflection tool, not a therapist. Messages aren’t monitored live.
                  </p>
                </div>
              )}
              {sessions.isError && <QueryError retry={sessions.refetch} />}
              {chat.isError && <QueryError retry={chat.refetch} />}
              {messages.map((m) => (
                <article
                  key={m.id}
                  className={`max-w-[92%] rounded-3xl px-5 py-4 ${m.role === 'user' ? 'ml-auto bg-secondary' : 'mr-auto border bg-card'}`}
                >
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">
                    {m.role === 'assistant' ? 'SORO AI' : 'You'}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-7">{m.content}</p>
                </article>
              ))}
              {busy && (
                <p role="status" className="text-sm text-muted-foreground">
                  {caps.data?.aiEnabled && consent
                    ? 'Saving your words and preparing a reply…'
                    : 'Saving your reflection…'}
                </p>
              )}
              {failure && (
                <div role="alert" className="experience-card">
                  <p className="text-sm">{failure}</p>
                  <button
                    className="experience-button mt-3"
                    disabled={busy || !consent}
                    onClick={retry}
                  >
                    Try the reply again
                  </button>
                </div>
              )}
              {messages.length >= 8 && (
                <p className="rounded-2xl bg-secondary p-4 text-sm leading-6">
                  You’ve made time to reflect. A pause, a glass of water or a conversation with
                  someone you trust might be a good next step. You can return whenever you choose.
                </p>
              )}
              <div className="safe-space-actions flex flex-wrap gap-2">
                {Object.entries(actions).map(([v, a]) => (
                  <button key={v} className="experience-tab text-xs" onClick={() => setAction(v)}>
                    {a.label}
                  </button>
                ))}
              </div>
              {action && (
                <div className="experience-card">
                  <h3 className="font-semibold">{actions[action].label}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {actions[action].description}
                  </p>
                  <div className="mt-4 flex gap-3">
                    <Link className="experience-button" href={actions[action].href}>
                      Continue <ArrowRight size={16} />
                    </Link>
                    <button className="experience-tab" onClick={() => setAction('')}>
                      Stay here
                    </button>
                  </div>
                </div>
              )}
              <div ref={bottom} />
            </div>
          </div>
          <form
            onSubmit={send}
            className="safe-space-composer shrink-0 border-t bg-card px-4 pt-3 pb-3 sm:px-7"
          >
            <div className="mx-auto max-w-3xl">
              {caps.data?.aiEnabled ? (
                <label className="mb-3 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                  <input
                    className="mt-1"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  <span>
                    I agree to send this conversation
                    {prefs.data?.memoryEnabled ? ' and my saved memories' : ''} to{' '}
                    {caps.data.dataDestination} for AI replies. Memory is optional and can be edited
                    or revoked.
                  </span>
                </label>
              ) : (
                <p className="mb-3 flex items-center gap-2 text-xs leading-5 text-muted-foreground">
                  <NotebookPen size={15} />
                  AI is off. Save a reflection or choose a tool.
                </p>
              )}
              <div className="flex items-end gap-2">
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Your message</span>
                  <textarea
                    aria-label="Your message"
                    className="experience-input max-h-32 resize-none"
                    rows={2}
                    value={text}
                    maxLength={10000}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Write a message…"
                  />
                </label>
                <button
                  className="experience-button min-h-12 px-4"
                  aria-label={
                    caps.data?.aiEnabled && consent ? 'Send to AI buddy' : 'Save reflection'
                  }
                  disabled={busy || !text.trim()}
                >
                  <Send size={20} />
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
                AI can be wrong. For urgent help, talk to someone.{' '}
                <Link href="/help-now" className="underline">
                  Talk to someone
                </Link>{' '}
                anytime.
              </p>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
