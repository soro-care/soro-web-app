'use client';

import PageHeader from '@/components/shared/PageHeader';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { bookingsAPI, type Booking, type BookingStatus } from '@/lib/api/bookings';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarX2,
  Clock,
  Eye,
  Headphones,
  Loader2,
  MoreVertical,
  Plus,
  Video,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/stores/authStore';
import { QueryError } from '@/components/experience/shared';
import { toast } from 'sonner';

// ─── Map backend status to display filter ─────────────────────────────────────
const FILTERS = [
  { label: 'Pending', status: 'Pending' as BookingStatus },
  { label: 'Next Up', status: 'Confirmed' as BookingStatus },
  { label: 'Changes', status: 'Rescheduled' as BookingStatus },
  { label: 'Done', status: 'Completed' as BookingStatus },
  { label: 'Cancelled', status: 'Cancelled' as BookingStatus },
] as const;
type FilterLabel = (typeof FILTERS)[number]['label'];

// ─── Format helpers ────────────────────────────────────────────────────────────
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getDisplayName(booking: Booking) {
  const pro = booking.professional;
  if (!pro) return '—';
  if (pro.isPeerCounselor) return `Peer Counselor · ${pro.counselorId ?? ''}`;
  return pro.name;
}

function getInitials(booking: Booking) {
  const name = booking.professional?.name ?? 'PC';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// ─── Session row (same visual as before) ──────────────────────────────────────
function SessionRow({
  booking,
  isLast,
  onCancel,
  onDetails,
}: {
  booking: Booking;
  isLast: boolean;
  onCancel: (b: Booking) => void;
  onDetails: (b: Booking) => void;
}) {
  const canCancel = ['Confirmed', 'Pending', 'Rescheduled'].includes(booking.status);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18 }}
      className={`flex items-center gap-4 px-5 py-4 ${
        !isLast ? 'border-b border-gray-100 dark:border-white/5' : ''
      }`}
    >
      <div className="w-11 h-11 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
        <span className="text-sm font-bold text-primary">{getInitials(booking)}</span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-foreground leading-tight truncate">
          {getDisplayName(booking)}
        </p>
        <p className="text-[11px] text-gray-400 mt-0.5">
          {booking.professional?.specialization ?? booking.concern}
        </p>
        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-gray-400">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(booking.date)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {booking.startTime} – {booking.endTime}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end gap-2 shrink-0">
        {booking.modality === 'Audio' ? (
          <Headphones className="w-5 h-5 text-primary" />
        ) : (
          <Video className="w-5 h-5 text-primary" />
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Session actions"
            className="p-1 text-gray-300 dark:text-gray-600 hover:text-gray-500 transition-colors outline-none"
          >
            <MoreVertical className="w-4 h-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 rounded-2xl p-1.5 border-gray-100 dark:border-gray-800 shadow-xl"
          >
            <DropdownMenuItem
              onClick={() => onDetails(booking)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium cursor-pointer"
            >
              <Eye className="w-4 h-4 mr-2 text-gray-400" /> View Details
            </DropdownMenuItem>
            {canCancel && (
              <DropdownMenuItem
                onClick={() => onCancel(booking)}
                className="rounded-xl px-3 py-2.5 text-sm font-bold text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
              >
                <XCircle className="w-4 h-4 mr-2" /> Cancel
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function SessionsPage() {
  const cache = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState<Booking | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterLabel>('Pending');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [isResponding, setIsResponding] = useState(false);

  const activeStatus = FILTERS.find((f) => f.label === activeFilter)!.status;
  const query = useQuery({
    queryKey: ['client-bookings', userId, activeStatus, page],
    queryFn: () => bookingsAPI.getMyBookings({ status: activeStatus, page, limit: 20 }),
  });
  const isLoading = query.isPending;
  const filtered = query.data?.data || [];
  const detailQuery = useQuery({
    queryKey: ['client-booking', userId, details?.id],
    enabled: !!details,
    queryFn: () => bookingsAPI.getBooking(details!.id),
  });
  const selected = detailQuery.data?.data || details;
  const filterIndex = FILTERS.findIndex((f) => f.label === activeFilter);

  // Cancel
  const handleCancel = async () => {
    if (!cancelTarget || !cancelReason.trim()) return;
    setIsCancelling(true);
    try {
      await bookingsAPI.cancelBooking(cancelTarget.id, cancelReason);
      await cache.invalidateQueries({ queryKey: ['client-bookings', userId] });
      toast.success('Session cancelled.');
      setCancelTarget(null);
      setCancelReason('');
    } catch {
      toast.error('Failed to cancel session.');
    } finally {
      setIsCancelling(false);
    }
  };

  async function respondToTimeChange(accept: boolean) {
    if (!selected || isResponding) return;
    setIsResponding(true);
    try {
      await bookingsAPI.confirmReschedule(selected.id, accept);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['client-bookings', userId] }),
        cache.invalidateQueries({ queryKey: ['client-booking', userId, selected.id] }),
      ]);
      setDetails(null);
      setActiveFilter(accept ? 'Next Up' : 'Cancelled');
      setPage(1);
      toast.success(accept ? 'New time accepted.' : 'New time declined. Appointment cancelled.');
    } catch {
      toast.error('Your response could not be saved. Please try again.');
    } finally {
      setIsResponding(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Sessions"
        rightSlot={
          <Link
            href="/sessions/book"
            className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5" />
          </Link>
        }
      />

      {/* Filter pill slider — identical to before */}
      <div className="px-4 my-6">
        <div className="relative flex bg-gray-100 dark:bg-white/5 rounded-full p-1">
          <motion.div
            className="absolute top-1 bottom-1 rounded-full bg-white dark:bg-primary-800 shadow-sm"
            animate={{
              width: `calc(${100 / FILTERS.length}% - 4px)`,
              x: `calc(${filterIndex * 100}% + ${filterIndex * 4}px + 2px)`,
            }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          />
          {FILTERS.map((f) => (
            <button
              key={f.label}
              onClick={() => {
                setActiveFilter(f.label);
                setPage(1);
              }}
              className={`flex-1 py-2.5 text-[11px] font-bold z-10 rounded-full relative transition-colors duration-200 whitespace-nowrap ${
                activeFilter === f.label
                  ? 'text-primary dark:text-white'
                  : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Session list */}
      <div className="max-w-2xl mx-auto px-4 pb-36">
        {query.isError ? (
          <QueryError retry={query.refetch} />
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400">
            <Loader2 className="w-7 h-7 animate-spin mb-3 text-primary" />
            <p className="text-sm font-medium">Loading your sessions…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-50 dark:bg-white/5 flex items-center justify-center mb-4 text-gray-300 dark:text-gray-600">
              <CalendarX2 className="w-8 h-8" strokeWidth={1.5} />
            </div>
            <h3 className="text-base font-bold text-foreground mb-1">
              No {activeFilter.toLowerCase()} sessions
            </h3>
            <p className="text-sm text-gray-400 mb-6 max-w-xs leading-relaxed">
              {activeFilter === 'Pending'
                ? 'Sessions awaiting confirmation will appear here.'
                : activeFilter === 'Next Up'
                  ? 'Your confirmed upcoming sessions will appear here.'
                  : activeFilter === 'Changes'
                    ? 'Time changes proposed by your professional will appear here for your response.'
                    : activeFilter === 'Done'
                      ? 'Completed sessions will be listed here.'
                      : 'Any cancelled sessions will show up here.'}
            </p>
            <Link
              href="/sessions/book"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-full font-bold text-sm hover:bg-primary/90 transition-colors shadow-md shadow-primary/25"
            >
              Book a Session <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="bg-white dark:bg-primary-900/50 rounded-[1.75rem] shadow-sm overflow-hidden border-b border-gray-100 dark:border-white/5">
            <AnimatePresence mode="popLayout">
              {filtered.map((booking, i) => (
                <SessionRow
                  key={booking.id}
                  booking={booking}
                  isLast={i === filtered.length - 1}
                  onDetails={setDetails}
                  onCancel={(b) => {
                    setCancelTarget(b);
                    setCancelReason('');
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {(query.data?.data.length || 0) > 0 && query.data!.pagination.totalPages > 1 && (
        <div className="mx-auto mb-6 flex max-w-2xl flex-wrap items-center gap-3 px-4">
          {page > 1 && (
            <button className="experience-tab" onClick={() => setPage((p) => p - 1)}>
              Previous sessions
            </button>
          )}
          <span className="text-sm">Page {page}</span>
          {page < query.data!.pagination.totalPages && (
            <button className="experience-tab" onClick={() => setPage((p) => p + 1)}>
              More sessions
            </button>
          )}
        </div>
      )}
      <Dialog
        open={!!details}
        onOpenChange={(open) => {
          if (!open) setDetails(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Session details</DialogTitle>
            <DialogDescription>Your appointment information.</DialogDescription>
          </DialogHeader>
          {detailQuery.isPending ? (
            <p role="status">Loading appointment…</p>
          ) : detailQuery.isError ? (
            <QueryError retry={detailQuery.refetch} />
          ) : (
            selected && (
              <div className="space-y-4 text-sm">
                <p className="font-semibold">
                  {getDisplayName(selected)} · {selected.status}
                </p>
                <p>
                  {formatDate(selected.date)} · {selected.startTime} – {selected.endTime} ·{' '}
                  {selected.modality}
                </p>
                <p className="whitespace-pre-wrap break-words">{selected.concern}</p>
                {selected.notes && (
                  <p className="whitespace-pre-wrap break-words text-muted-foreground">
                    {selected.notes}
                  </p>
                )}
                {selected.status === 'Confirmed' &&
                  selected.meetingLink?.startsWith('https://') && (
                    <a
                      className="experience-button"
                      href={selected.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open session room
                    </a>
                  )}
                {selected.status === 'Rescheduled' && (
                  <section className="rounded-2xl border border-border p-4">
                    <h3 className="font-semibold">Does this new time work for you?</h3>
                    <p className="mt-2 text-muted-foreground">
                      Your professional proposed the time shown above. Declining cancels this
                      appointment; you can book another time.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        className="experience-button"
                        disabled={isResponding}
                        onClick={() => respondToTimeChange(true)}
                      >
                        Accept new time
                      </button>
                      <button
                        className="experience-tab"
                        disabled={isResponding}
                        onClick={() => respondToTimeChange(false)}
                      >
                        Decline and cancel
                      </button>
                    </div>
                  </section>
                )}
                <p className="text-muted-foreground">
                  For a time change, contact your professional or{' '}
                  <Link href="/support" className="text-primary underline">
                    SORO support
                  </Link>
                  . You will be asked to confirm a rescheduled appointment.
                </p>
              </div>
            )
          )}
        </DialogContent>
      </Dialog>
      {/* Cancel dialog — same UI as before */}
      <Dialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-[2rem] p-7 border-gray-100 dark:border-gray-800 shadow-2xl">
          <DialogHeader className="text-left mb-5">
            <div className="w-11 h-11 rounded-full bg-red-50 dark:bg-red-500/15 text-red-500 flex items-center justify-center mb-4">
              <AlertCircle className="w-5 h-5" />
            </div>
            <DialogTitle className="text-lg font-bold">Cancel Session?</DialogTitle>
            <DialogDescription className="text-sm text-gray-500 mt-1.5">
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <label className="block text-sm font-bold text-foreground mb-2">
            Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Brief reason to notify the counselor…"
            className="w-full px-4 py-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary transition-all text-foreground placeholder:text-gray-400 mb-6"
          />
          <DialogFooter className="flex gap-3">
            <button
              onClick={() => setCancelTarget(null)}
              disabled={isCancelling}
              className="flex-1 py-3 rounded-xl font-bold text-sm text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
            >
              Keep Session
            </button>
            <button
              onClick={handleCancel}
              disabled={isCancelling || !cancelReason.trim()}
              className="flex-1 py-3 rounded-xl font-bold text-sm text-white bg-red-500 hover:bg-red-600 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
            >
              {isCancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Yes, Cancel'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
