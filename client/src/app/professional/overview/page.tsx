'use client';
import { professionalAPI } from '@/lib/api/professional';
import { bookingsAPI } from '@/lib/api/bookings';
import { useAuthStore } from '@/lib/stores/authStore';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, BookOpen, CalendarDays, Clock3, Users, Video } from 'lucide-react';
import Link from 'next/link';

export default function ProfessionalOverviewPage() {
  const user = useAuthStore((state) => state.user);
  const stats = useQuery({
    queryKey: ['professional-stats', user?.id],
    queryFn: professionalAPI.getStats,
  });
  const recent = useQuery({
    queryKey: ['professional-recent-bookings', user?.id],
    queryFn: () => bookingsAPI.getMyBookings({ limit: 4 }),
  });
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-5 py-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary dark:text-blue-200">
            Your care workspace
          </p>
          <h1 className="mt-3 font-semibold">Hello, {user?.name?.split(' ')[0] || 'Counselor'}.</h1>
          <p className="mt-3 text-sm text-foreground/60">
            A clear view of your day. More room for meaningful care.
          </p>
        </div>
        <Link
          href="/professional/availability"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-foreground/15 bg-background px-5 text-sm font-medium"
        >
          <CalendarDays size={16} /> Manage availability
        </Link>
      </header>
      {stats.isPending && <p role="status">Loading your overview…</p>}
      {stats.isError && (
        <p role="alert">
          Unable to load your overview.{' '}
          <button className="underline" onClick={() => stats.refetch()}>
            Retry
          </button>
        </p>
      )}
      {stats.data && (
        <section aria-label="Practice statistics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: 'Upcoming sessions', value: stats.data.upcomingBookings, icon: CalendarDays },
            { label: 'Pending requests', value: stats.data.pendingRequests, icon: Clock3 },
            { label: 'Completed sessions', value: stats.data.completedBookings, icon: Video },
            { label: 'Clients supported', value: stats.data.totalClients, icon: Users },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="workspace-panel p-5 sm:p-6">
              <Icon size={20} className="mb-6 text-primary dark:text-blue-200" />
              <p className="text-3xl font-semibold tracking-tight">{value}</p>
              <p className="mt-2 text-xs leading-5 text-foreground/60 sm:text-sm">{label}</p>
            </div>
          ))}
        </section>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="workspace-panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-foreground/10 p-6">
            <h2 className="text-lg font-semibold">Recent appointments</h2>
            <Link
              href="/professional/sessions"
              className="text-sm font-medium text-primary dark:text-blue-200"
            >
              View all →
            </Link>
          </div>
          {recent.isPending && (
            <p role="status" className="p-6 text-sm">
              Loading appointments…
            </p>
          )}
          {recent.isError && (
            <p role="alert" className="p-6 text-sm">
              Appointments could not load.{' '}
              <button className="underline" onClick={() => recent.refetch()}>
                Retry
              </button>
            </p>
          )}
          {recent.data?.data?.length === 0 && (
            <div className="px-6 py-14 text-center">
              <CalendarDays size={30} className="mx-auto text-foreground/30" />
              <h3 className="mt-4 font-medium">Your next conversation starts here.</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-foreground/60">
                Appointments appear here when a client books a session. Keep your availability up to
                date.
              </p>
            </div>
          )}
          {recent.data?.data?.map((booking) => (
            <Link
              key={booking.id}
              href="/professional/sessions"
              className="flex items-center gap-4 border-b border-foreground/5 p-5 last:border-0 hover:bg-primary/[.03]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/5 text-primary dark:text-blue-200">
                <Video size={19} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {booking.user?.name || 'Private client'}
                </span>
                <span className="mt-1 block text-xs text-foreground/60">
                  {new Date(booking.date).toLocaleDateString()} · {booking.startTime}
                </span>
              </span>
              <span className="text-xs text-foreground/60">{booking.status}</span>
            </Link>
          ))}
        </section>
        <aside className="space-y-5">
          <Link
            href="/professional/sessions"
            className="relative block overflow-hidden rounded-[20px] bg-[#074780] p-7 text-white"
          >
            <span
              className="absolute -bottom-12 -right-12 h-44 w-44 rounded-full border-[25px] border-white/5"
              aria-hidden="true"
            />
            <Video size={25} />
            <h2 className="mt-7 text-xl font-semibold">Make space for care.</h2>
            <p className="mt-3 text-sm leading-6 text-blue-100">
              Review requests, manage sessions, and keep your notes together.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">
              Open sessions <ArrowUpRight size={17} />
            </span>
          </Link>
          <Link
            href="/professional/resources"
            className="workspace-panel flex items-center gap-4 p-6"
          >
            <span className="rounded-xl bg-accent/20 p-3">
              <BookOpen size={21} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">Your resource studio</span>
              <span className="mt-1 block text-xs text-foreground/60">
                Practical tools for your practice
              </span>
            </span>
            <ArrowUpRight size={18} />
          </Link>
        </aside>
      </div>
      {stats.data && (
        <p className="text-xs text-foreground/50">
          {stats.data.totalBookings} total bookings · {stats.data.weeklyBookings} bookings in the
          past 7 days
        </p>
      )}
    </div>
  );
}
