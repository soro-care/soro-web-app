'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, FileText, Leaf, Users, UserCheck } from 'lucide-react';
import { adminAPI } from '@/lib/api/admin';
import { useAuthStore } from '@/lib/stores/authStore';
import { Button } from '@/components/ui/button';
export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const query = useQuery({ queryKey: ['admin-stats'], queryFn: adminAPI.getStats });
  const stats = query.data;
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[.18em] text-foreground/50">
            A little care. A lasting difference.
          </p>
          <h1 className="font-semibold">Your community, at a glance.</h1>
          <p className="mt-2 text-sm text-foreground/60">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}. Here’s what needs your attention.
          </p>
        </div>
        <Button asChild>
          <Link href="/content/new">
            <FileText size={16} /> Create a Drop
          </Link>
        </Button>
      </div>
      {query.isPending && <p role="status">Loading your community overview…</p>}
      {query.isError && (
        <div role="alert" className="workspace-panel p-5">
          Unable to load the overview.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Try again
          </button>
        </div>
      )}
      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Community members',
                value: stats.totalUsers,
                detail: `${stats.newUsersThisMonth} joined this month`,
                icon: Users,
                href: '/users',
              },
              {
                label: 'Care professionals',
                value: stats.totalProfessionals,
                detail: 'Registered on Soro',
                icon: UserCheck,
                href: '/users?role=PROFESSIONAL',
              },
              {
                label: 'Total bookings',
                value: stats.totalBookings,
                detail: `${stats.pendingBookings} awaiting confirmation`,
                icon: CalendarDays,
                href: '/all-bookings',
              },
              {
                label: 'Completed sessions',
                value: stats.completedBookings,
                detail: 'Connections made',
                icon: Leaf,
                href: '/all-bookings',
              },
            ].map(({ label, value, detail, icon: Icon, href }) => (
              <Link
                href={href}
                key={label}
                className="workspace-panel p-4 transition-transform hover:-translate-y-1"
              >
                <div className="mb-5 flex items-center gap-3">
                  <span className="rounded-lg border border-foreground/10 bg-accent/10 p-2">
                    <Icon size={18} />
                  </span>
                  <p className="text-sm">{label}</p>
                </div>
                <div className="rounded-xl border border-foreground/10 px-4 py-3">
                  <p className="text-3xl font-semibold tracking-tight">{value.toLocaleString()}</p>
                  <p className="mt-2 text-xs text-foreground/55">{detail}</p>
                </div>
              </Link>
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="workspace-panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-foreground/10 bg-accent/10 p-5">
                <h2 className="font-semibold">Your next steps</h2>
                <ArrowUpRight size={18} />
              </div>
              {[
                {
                  label: 'Bookings awaiting confirmation',
                  href: '/all-bookings',
                  count: stats.pendingBookings,
                },
                {
                  label: 'Write something that helps someone',
                  href: '/content',
                  count: 'Soro Drops',
                },
                {
                  label: 'Respond to support & partnership enquiries',
                  href: '/support-tickets',
                  count: 'Open inbox',
                },
                ...(user?.role === 'SUPERADMIN'
                  ? [
                      {
                        label: 'Content awaiting moderation',
                        href: '/moderation',
                        count: stats.flaggedContent,
                      },
                      {
                        label: 'Review peer applications',
                        href: '/peer-applications',
                        count: 'Review',
                      },
                    ]
                  : []),
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between gap-4 border-b border-foreground/5 px-5 py-4 text-sm last:border-0 hover:bg-accent/5"
                >
                  <span>{item.label}</span>
                  <span className="shrink-0 rounded-full bg-accent/20 px-3 py-1 text-xs">
                    {item.count}
                  </span>
                </Link>
              ))}
            </section>
            <section className="workspace-panel p-6">
              <p className="text-xs uppercase tracking-widest text-foreground/50">
                Community pulse
              </p>
              <h2 className="mt-3 text-xl font-semibold">Space to speak. People who listen.</h2>
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-accent/25 p-5">
                  <p className="text-3xl font-semibold">{stats.totalEchoStories}</p>
                  <p className="mt-2 text-sm">Echo stories shared</p>
                </div>
                <div className="rounded-2xl bg-accent/10 p-5">
                  <p className="text-3xl font-semibold">{stats.activeUsers}</p>
                  <p className="mt-2 text-sm">Active accounts</p>
                </div>
              </div>
              <p className="mt-6 text-sm leading-relaxed text-foreground/60">
                Every number represents a person. Keep support timely, content thoughtful, and the
                community welcoming.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
