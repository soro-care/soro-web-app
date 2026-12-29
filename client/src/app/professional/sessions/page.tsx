// app/(professional)/sessions/page.tsx
'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Search,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { apiClient } from '@/lib/api/client';
import { bookingsAPI, type Booking as APIBooking } from '@/lib/api/bookings';
import { toast } from 'sonner';
import Link from 'next/link';

// ─── Design tokens ─────────────────────────────────────────────────────────
const gc =
  'bg-white/70 dark:bg-white/5 border border-[#C8D5E8] dark:border-white/8 backdrop-blur-sm';

// ─── Types ──────────────────────────────────────────────────────────────────
type Status = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Rescheduled';
type Filter_ = 'all' | 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Rescheduled';

interface Session {
  id: string;
  name: string;
  initials: string;
  date: string;
  time: string;
  type: 'Video' | 'Voice' | 'Chat';
  concern: string;
  status: Status;
  notes?: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────────
const TypeIcon = ({ type }: { type: string }) => {
  if (type === 'Video') return <Video className="w-3.5 h-3.5" />;
  if (type === 'Voice') return <Mic className="w-3.5 h-3.5" />;
  return <MessageSquare className="w-3.5 h-3.5" />;
};

const statusMeta: Record<Status, { label: string; pill: string }> = {
  Rescheduled: { label: 'Rescheduled', pill: 'bg-amber-100 text-amber-700' },
  Pending: {
    label: 'Pending',
    pill: 'bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
  Confirmed: {
    label: 'Confirmed',
    pill: 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  },
  Completed: {
    label: 'Completed',
    pill: 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-200',
  },
  Cancelled: {
    label: 'Cancelled',
    pill: 'bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400',
  },
};

type WeeklyAvailability = {
  day: string;
  available: boolean;
  slots: Array<{ startTime: string; endTime: string }>;
};

function RescheduleDialog({
  session,
  onClose,
  onSaved,
}: {
  session: Session;
  onClose: () => void;
  onSaved: (date: string, start: string, end: string) => void;
}) {
  const [days, setDays] = useState<WeeklyAvailability[]>([]);
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    apiClient
      .get<{ data: WeeklyAvailability[] }>('/availability')
      .then(({ data }) => {
        if (active) setDays(data.data);
      })
      .catch(() => {
        if (active) setError('Could not load your availability. Close and try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const day = date
    ? new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(
        new Date(`${date}T12:00:00Z`),
      )
    : '';
  const slots = days.find((d) => d.day === day && d.available)?.slots ?? [];
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const selected = slots.find((s) => `${s.startTime}/${s.endTime}` === slot);
    if (!selected || saving) return;
    setSaving(true);
    setError('');
    try {
      await bookingsAPI.rescheduleBooking(session.id, {
        newDate: date,
        newStartTime: selected.startTime,
        newEndTime: selected.endTime,
      });
      onSaved(date, selected.startTime, selected.endTime);
      onClose();
      toast.success('New time sent to the client for confirmation.');
    } catch {
      setError('Could not change the time. The slot may be booked or in the past.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reschedule session</DialogTitle>
          <DialogDescription>
            Propose a new time for {session.name}. Times are in WAT.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <label className="block text-sm font-medium">
            Date
            <input
              type="date"
              required
              value={date}
              disabled={saving}
              onChange={(e) => {
                setDate(e.target.value);
                setSlot('');
                setError('');
              }}
              className="mt-2 block w-full rounded-xl border bg-background p-3"
            />
          </label>
          <label className="block text-sm font-medium">
            Available time
            <select
              required
              value={slot}
              disabled={!date || loading || saving}
              onChange={(e) => setSlot(e.target.value)}
              className="mt-2 block w-full rounded-xl border bg-background p-3"
            >
              <option value="">{loading ? 'Loading…' : 'Choose a time'}</option>
              {slots.map((s) => (
                <option key={`${s.startTime}/${s.endTime}`} value={`${s.startTime}/${s.endTime}`}>
                  {s.startTime} – {s.endTime}
                </option>
              ))}
            </select>
          </label>
          {date && !loading && !slots.length && (
            <p className="text-sm">No times offered on this day.</p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <DialogFooter>
            <button
              disabled={!slot || saving}
              className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Propose time'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Notes modal ────────────────────────────────────────────────────────────
function NotesModal({
  session,
  onClose,
  onSave,
}: {
  session: Session;
  onClose: () => void;
  onSave: (notes: string) => Promise<void>;
}) {
  const [text, setText] = useState(session.notes ?? '');
  const [saving, setSaving] = useState(false);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-x-4 bottom-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[480px] z-[110] rounded-[2rem] sm:rounded-2xl p-6 shadow-2xl"
        style={{
          background: 'var(--background, #EEF2F8)',
          border: '1px solid #C8D5E8',
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-foreground">Session Notes</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {session.name} · {session.date}
            </p>
          </div>

          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-full flex items-center justify-center ${gc}`}
          >
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={10000}
          placeholder="Record observations, homework assigned, next steps…"
          className={`w-full px-4 py-3 rounded-2xl text-sm text-foreground placeholder:text-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all ${gc}`}
        />

        <p className="text-[10px] text-gray-400 mt-1.5">Confidential · for your records only</p>

        <div className="flex gap-2 mt-4">
          <button
            onClick={onClose}
            className={`flex-1 py-3 rounded-2xl text-xs font-bold text-foreground ${gc}`}
          >
            Cancel
          </button>

          <button
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave(text);
                onClose();
              } catch {
                toast.error('Unable to save notes. Please try again.');
              } finally {
                setSaving(false);
              }
            }}
            className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground text-xs font-bold shadow-md shadow-primary/25 hover:bg-primary-600 transition-colors"
          >
            Save Notes
          </button>
        </div>
      </motion.div>
    </>
  );
}

// ─── Session card ───────────────────────────────────────────────────────────
function SessionCard({
  s,
  onAccept,
  onDecline,
  onComplete,
  onNotes,
  onReschedule,
}: {
  s: Session;
  onAccept: () => void;
  onDecline: () => void;
  onComplete: () => void;
  onNotes: () => void;
  onReschedule: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const meta = statusMeta[s.status];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl p-4 transition-all ${gc}`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center text-xs font-bold text-white shrink-0">
          {s.initials}
        </div>

        {/* Body */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <p className="text-sm font-bold text-foreground">{s.name}</p>

            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.pill}`}>
              {meta.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400 mb-2">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {s.date}
            </span>

            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {s.time}
            </span>

            <span
              className={`flex items-center gap-1 font-semibold ${
                s.type === 'Video'
                  ? 'text-primary dark:text-primary-200'
                  : s.type === 'Voice'
                    ? 'text-violet-600 dark:text-violet-400'
                    : 'text-teal-700 dark:text-teal-400'
              }`}
            >
              <TypeIcon type={s.type} />
              {s.type}
            </span>
          </div>

          <p className="text-xs text-gray-600 dark:text-gray-300 mb-3">
            <span className="text-gray-400">Concern: </span>
            {s.concern}
          </p>

          {/* Notes */}
          {s.notes && (
            <div className="bg-primary/5 dark:bg-primary/10 border border-primary/15 rounded-xl px-3 py-2 mb-3">
              <p className="text-[10px] font-bold text-primary mb-0.5 uppercase tracking-wide">
                Session Notes
              </p>

              <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">{s.notes}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            {s.status === 'Pending' && (
              <>
                <button
                  onClick={onAccept}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-full shadow-sm shadow-primary/25 hover:bg-primary-600 active:scale-95 transition-all"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Accept
                </button>

                <button
                  onClick={onDecline}
                  className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full active:scale-95 transition-all ${gc} text-gray-500 hover:text-red-500 hover:border-red-300 dark:hover:border-red-500/30`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Decline
                </button>
              </>
            )}

            {s.status === 'Confirmed' && (
              <>
                <Link
                  href={`/session-room/${encodeURIComponent(s.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-full shadow-sm shadow-primary/25 hover:bg-primary-600 active:scale-95 transition-all"
                >
                  <Video className="w-3.5 h-3.5" />
                  Join Session
                </Link>

                <button
                  onClick={onComplete}
                  className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full active:scale-95 transition-all ${gc} text-gray-600 dark:text-gray-300`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Complete
                </button>
              </>
            )}

            {(s.status === 'Completed' || s.status === 'Confirmed') && (
              <button
                onClick={onNotes}
                className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full active:scale-95 transition-all ${gc} text-gray-500 dark:text-gray-400`}
              >
                <FileText className="w-3.5 h-3.5" />
                {s.notes ? 'Edit Notes' : 'Add Notes'}
              </button>
            )}
          </div>
        </div>

        {/* Menu */}
        <div className="relative shrink-0">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              menuOpen ? 'bg-primary/10' : 'hover:bg-[#D0DCE8] dark:hover:bg-white/5'
            }`}
          >
            <MoreHorizontal className="w-4 h-4 text-gray-500" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />

                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  className={`absolute right-0 top-9 w-40 rounded-2xl shadow-xl z-50 overflow-hidden ${gc}`}
                >
                  {s.status === 'Confirmed' && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onReschedule();
                      }}
                      className="w-full border-b border-primary/10 px-4 py-3 text-left text-xs font-semibold hover:bg-primary/5"
                    >
                      Reschedule
                    </button>
                  )}
                  {s.status === 'Confirmed' &&
                    ['Copy session page link'].map((item) => (
                      <button
                        key={item}
                        onClick={async () => {
                          setMenuOpen(false);
                          try {
                            await navigator.clipboard.writeText(
                              `${window.location.origin}/session-room/${encodeURIComponent(s.id)}`,
                            );
                            toast.success('Session page link copied');
                          } catch {
                            toast.error('Could not copy the link');
                          }
                        }}
                        className="w-full text-left px-4 py-3 text-xs font-semibold text-foreground hover:bg-primary/5 transition-colors border-b border-[#E4EBF5] dark:border-white/5 last:border-0"
                      >
                        {item}
                      </button>
                    ))}

                  {s.status !== 'Cancelled' && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onDecline();
                      }}
                      className="w-full text-left px-4 py-3 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/5 transition-colors"
                    >
                      Cancel Session
                    </button>
                  )}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────
export default function ProfessionalSessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [filter, setFilter] = useState<Filter_>('all');
  const [search, setSearch] = useState('');
  const [notesSession, setNotesSession] = useState<Session | null>(null);
  const [rescheduleSession, setRescheduleSession] = useState<Session | null>(null);

  // ─── Load sessions ───────────────────────────────────────
  useEffect(() => {
    bookingsAPI
      .getMyBookings({ limit: 100 })
      .then((res) => {
        const mapped: Session[] = res.data.map((b: APIBooking) => ({
          id: b.id,

          name: b.user?.name ?? 'Client',

          initials: (b.user?.name ?? 'CL')
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),

          date: new Date(b.date).toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          }),

          time: `${b.startTime} – ${b.endTime}`,

          type: b.modality === 'Audio' ? 'Voice' : 'Video',

          concern: b.concern,

          status: b.status as Session['status'],

          notes: undefined,
        }));

        setSessions(mapped);
      })
      .catch(() => {
        toast.error('Failed to load sessions.');
      })
      .finally(() => setIsLoading(false));
  }, []);

  // ─── Update status ──────────────────────────────────────
  const updateStatus = async (id: string, status: Status) => {
    const prev = sessions.find((s) => s.id === id);

    // Optimistic update
    setSessions((s) => s.map((ses) => (ses.id === id ? { ...ses, status } : ses)));

    try {
      if (status === 'Confirmed') {
        await bookingsAPI.confirmBooking(id);
      }

      if (status === 'Completed') {
        await bookingsAPI.completeBooking(id);
      }

      if (status === 'Cancelled') {
        await bookingsAPI.cancelBooking(id, 'Declined by counselor');
      }

      toast.success(`Session ${status.toLowerCase()}.`);
    } catch {
      // Revert on failure
      if (prev) {
        setSessions((s) => s.map((ses) => (ses.id === id ? prev : ses)));
      }

      toast.error('Action failed. Please try again.');
    }
  };

  const updateNotes = async (id: string, notes: string) => {
    await apiClient.put(`/professional/bookings/${id}/notes`, { notes });
    toast.success('Notes saved');
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, notes } : s)));
  };

  // ─── Filters ────────────────────────────────────────────
  const FILTERS: Array<{
    v: Filter_;
    label: string;
  }> = [
    { v: 'all', label: 'All' },
    { v: 'Pending', label: 'Pending' },
    { v: 'Confirmed', label: 'Confirmed' },
    { v: 'Rescheduled', label: 'Changes' },
    { v: 'Completed', label: 'Completed' },
    { v: 'Cancelled', label: 'Cancelled' },
  ];

  const filtered = sessions.filter((s) => {
    const matchFilter = filter === 'all' || s.status === filter;

    const matchSearch =
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.concern.toLowerCase().includes(search.toLowerCase());

    return matchFilter && matchSearch;
  });

  const counts: Record<string, number> = {};

  FILTERS.forEach((f) => {
    counts[f.v] = f.v === 'all' ? sessions.length : sessions.filter((s) => s.status === f.v).length;
  });

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div className="hidden lg:block">
        <h1 className="text-2xl font-bold text-foreground font-serif italic">Sessions</h1>

        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Manage all your client sessions
        </p>
      </div>

      {/* Search */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client or concern…"
            className={`w-full pl-11 pr-4 py-3 rounded-2xl text-sm text-foreground placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all ${gc}`}
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.v}
              onClick={() => setFilter(f.v)}
              className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all ${
                filter === f.v
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                  : `${gc} text-gray-500 dark:text-gray-400 hover:border-primary/30`
              }`}
            >
              {f.label}

              <span
                className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                  filter === f.v
                    ? 'bg-white/20 text-white'
                    : 'bg-[#D0DCE8] dark:bg-white/10 text-gray-500 dark:text-gray-400'
                }`}
              >
                {counts[f.v]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {isLoading ? (
        <div
          className={`rounded-2xl p-12 flex flex-col items-center justify-center text-center ${gc}`}
        >
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />

          <p className="text-sm font-semibold text-foreground">Loading sessions...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className={`rounded-2xl p-12 text-center ${gc}`}>
          <Calendar
            className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600"
            strokeWidth={1.5}
          />

          <p className="text-base font-bold text-foreground mb-1">No sessions found</p>

          <p className="text-xs text-gray-400">
            {search ? 'Try different search terms' : `No ${filter} sessions`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <SessionCard
              key={s.id}
              s={s}
              onAccept={() => updateStatus(s.id, 'Confirmed')}
              onDecline={() => updateStatus(s.id, 'Cancelled')}
              onComplete={() => updateStatus(s.id, 'Completed')}
              onReschedule={() => setRescheduleSession(s)}
              onNotes={() => {
                void apiClient
                  .get<{ notes: string }>(`/professional/bookings/${s.id}/notes`)
                  .then(({ data }) => setNotesSession({ ...s, notes: data.notes }))
                  .catch(() => toast.error('Unable to load notes'));
              }}
            />
          ))}
        </div>
      )}
      {rescheduleSession && (
        <RescheduleDialog
          session={rescheduleSession}
          onClose={() => setRescheduleSession(null)}
          onSaved={(date, start, end) => {
            const label = new Intl.DateTimeFormat('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              timeZone: 'UTC',
            }).format(new Date(`${date}T00:00:00Z`));
            setSessions((items) =>
              items.map((item) =>
                item.id === rescheduleSession.id
                  ? { ...item, status: 'Rescheduled', date: label, time: `${start} – ${end}` }
                  : item,
              ),
            );
          }}
        />
      )}

      {/* Notes Modal */}
      <AnimatePresence>
        {notesSession && (
          <NotesModal
            session={notesSession}
            onClose={() => setNotesSession(null)}
            onSave={(notes) => updateNotes(notesSession.id, notes)}
          />
        )}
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
