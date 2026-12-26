'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
type Application = {
  id: string;
  status: string;
  motivation: string;
  experience: string;
  availability: string;
  createdAt: string;
  user: { name: string; email: string; isPeerCounselor: boolean };
};
export default function ApplicationsPage() {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['peer-applications', page],
    queryFn: async () =>
      (
        await apiClient.get<{ applications: Application[]; total: number }>(
          '/admin/operations/applications',
          { params: { page, limit: 10 } },
        )
      ).data,
  });
  async function act(a: Application, status?: 'Accepted' | 'Rejected') {
    if (busy) return;
    const enable = !a.user.isPeerCounselor;
    if (
      !window.confirm(
        status
          ? `${status === 'Accepted' ? 'Accept' : 'Reject'} this application?`
          : `${enable ? 'Enable' : 'Disable'} peer training access? This does not grant a professional account.`,
      )
    )
      return;
    setBusy(a.id);
    try {
      if (status) await apiClient.put(`/psn/applications/${a.id}/review`, { status });
      else
        await apiClient.post(`/admin/operations/applications/${a.id}/enrollment`, {
          enabled: enable,
        });
      await query.refetch();
      toast.success('Application updated');
    } catch {
      toast.error('Unable to update this application');
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-semibold">Peer applications</h1>
        <p className="mt-2 text-sm text-foreground/60">
          Review experience, approve applications, and manage training access.
        </p>
      </div>
      <div className="rounded-2xl border border-accent/50 bg-accent/15 p-5 text-sm leading-6">
        Accepting an application starts the enrollment process. Enable training access separately
        after your team has verified enrollment. Professional clinical access is managed separately.
      </div>
      {query.isPending && <p role="status">Loading applications…</p>}
      {query.isError && (
        <p role="alert">
          Unable to load applications.{' '}
          <button onClick={() => query.refetch()} className="underline">
            Retry
          </button>
        </p>
      )}
      {query.data?.applications.length === 0 && (
        <p className="workspace-panel p-8">No applications yet.</p>
      )}
      {query.data?.applications.map((a) => (
        <article key={a.id} className="workspace-panel p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{a.user.name}</h2>
              <p className="mt-1 break-all text-sm text-foreground/60">{a.user.email}</p>
            </div>
            <span className="rounded-full bg-accent/20 px-3 py-1 text-xs">{a.status}</span>
          </div>
          <dl className="mt-5 grid gap-5 text-sm md:grid-cols-3">
            {[
              ['Motivation', a.motivation],
              ['Experience', a.experience],
              ['Availability', a.availability],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="mb-2 font-semibold">{label}</dt>
                <dd className="whitespace-pre-wrap break-words leading-6 text-foreground/65">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-3">
            {a.status === 'Pending' && (
              <>
                <Button disabled={busy !== null} onClick={() => act(a, 'Accepted')}>
                  Accept application
                </Button>
                <Button
                  variant="outline"
                  disabled={busy !== null}
                  onClick={() => act(a, 'Rejected')}
                >
                  Reject
                </Button>
              </>
            )}
            {a.status === 'Accepted' && (
              <Button disabled={busy !== null} onClick={() => act(a)}>
                {a.user.isPeerCounselor ? 'Disable training access' : 'Enable training access'}
              </Button>
            )}
          </div>
        </article>
      ))}
      {query.data && query.data.applications.length > 0 && query.data.total > 10 && (
        <div className="flex items-center justify-between">
          {page > 1 && (
            <Button variant="ghost" onClick={() => setPage(page - 1)}>
              Previous
            </Button>
          )}
          <span className="text-sm">Page {page}</span>
          {page * 10 < query.data.total && (
            <Button variant="ghost" onClick={() => setPage(page + 1)}>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
