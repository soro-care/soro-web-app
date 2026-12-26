'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
type Summary = {
  openTickets: number;
  drafts: number;
  pendingApplications: number;
  publishedPosts: number;
  emailConfigured: boolean;
  emailFrom: string;
  roles: { role: string; _count: number }[];
  bookingStatuses: { status: string; _count: number }[];
};
type Delivery = {
  failureReason?: string | null;
  id: string;
  subject: string;
  status: string;
  attempts: number;
  createdAt: string;
};
export default function Operations() {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const summary = useQuery({
    queryKey: ['operations-summary'],
    queryFn: async () => (await apiClient.get<Summary>('/admin/operations/summary')).data,
  });
  const emails = useQuery({
    queryKey: ['email-deliveries', page],
    queryFn: async () =>
      (
        await apiClient.get<{ emails: Delivery[]; total: number }>('/admin/operations/emails', {
          params: { page, limit: 15 },
        })
      ).data,
  });
  async function refresh(id: string) {
    if (busy) return;
    setBusy(id);
    try {
      await apiClient.post(`/admin/operations/emails/${id}/refresh`);
      await emails.refetch();
    } catch {
      toast.error('Unable to refresh provider status');
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="space-y-6">
      <h1 className="font-semibold">Operations</h1>
      <p className="text-sm text-foreground/60">A clear view of the work behind the care.</p>
      {summary.isPending && <p role="status">Loading operations…</p>}
      {summary.isError && (
        <p role="alert">
          Unable to load operations.{' '}
          <button className="underline" onClick={() => summary.refetch()}>
            Retry
          </button>
        </p>
      )}
      {summary.data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Open enquiries', summary.data.openTickets],
              ['Pending applications', summary.data.pendingApplications],
              ['Draft Drops', summary.data.drafts],
              ['Published Drops', summary.data.publishedPosts],
            ].map(([label, count]) => (
              <div key={label} className="workspace-panel p-6">
                <p className="text-sm text-foreground/60">{label}</p>
                <p className="mt-3 text-3xl font-semibold">{count}</p>
              </div>
            ))}
          </div>
          <div className="workspace-panel p-6">
            <h2 className="font-semibold">Email service</h2>
            <p className="mt-3 break-all text-sm text-foreground/65">
              {summary.data.emailConfigured ? 'Provider key configured' : 'Provider key missing'} ·
              From: {summary.data.emailFrom}
            </p>
            <p className="mt-2 text-xs leading-5 text-foreground/55">
              Configured does not confirm domain verification. Accepted means the provider received
              the email. Refresh a record to check delivered, bounced, or failed status. Delivery to
              a mail server does not guarantee inbox placement.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                title: 'Account roles',
                values: summary.data.roles.map((r) => ({ label: r.role, count: r._count })),
              },
              {
                title: 'Booking pipeline',
                values: summary.data.bookingStatuses.map((r) => ({
                  label: r.status,
                  count: r._count,
                })),
              },
            ].map((section) => (
              <section key={section.title} className="workspace-panel p-6">
                <h2 className="mb-4 font-semibold">{section.title}</h2>
                {section.values.map((v) => (
                  <div
                    key={v.label}
                    className="flex justify-between border-t border-foreground/10 py-3 text-sm"
                  >
                    <span>{v.label}</span>
                    <span>{v.count}</span>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </>
      )}
      <section className="workspace-panel p-5">
        <h2 className="mb-4 font-semibold">Email delivery activity</h2>
        {emails.isPending && <p role="status">Loading deliveries…</p>}
        {emails.isError && (
          <p role="alert">
            Unable to load deliveries.{' '}
            <button onClick={() => emails.refetch()} className="underline">
              Retry
            </button>
          </p>
        )}
        {emails.data?.emails.length === 0 && (
          <p className="text-sm text-foreground/60">
            Delivery records will appear after the next email checkpoint.
          </p>
        )}
        <div className="space-y-3">
          {emails.data?.emails.map((email) => (
            <div
              key={email.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-foreground/10 p-4"
            >
              <div className="min-w-0">
                <p className="break-words text-sm font-medium">{email.subject}</p>
                {email.failureReason && (
                  <p className="mt-2 max-w-xl text-sm text-amber-700 dark:text-amber-300">
                    {email.failureReason}
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground/55">
                  {email.status} · {email.attempts} attempts ·{' '}
                  {new Date(email.createdAt).toLocaleString()}
                </p>
              </div>
              <Button variant="ghost" disabled={busy !== null} onClick={() => refresh(email.id)}>
                Refresh status
              </Button>
            </div>
          ))}
        </div>
        {emails.data && emails.data.emails.length > 0 && emails.data.total > 15 && (
          <div className="mt-5 flex justify-between">
            {page > 1 && (
              <Button variant="ghost" onClick={() => setPage(page - 1)}>
                Previous
              </Button>
            )}
            {page * 15 < emails.data.total && (
              <Button variant="ghost" onClick={() => setPage(page + 1)}>
                Next
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
