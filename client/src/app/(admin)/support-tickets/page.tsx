'use client';
import { apiClient } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
type Ticket = {
  id: string;
  name: string;
  email: string;
  purpose: string;
  organization?: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
  message?: string;
};
export default function SupportTicketsPage() {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ['support-tickets', page],
    queryFn: async () =>
      (
        await apiClient.get<{ tickets: Ticket[]; pagination: { total: number } }>(
          '/admin/support',
          { params: { page, limit: 20 } },
        )
      ).data,
  });
  const detail = useQuery({
    queryKey: ['support-ticket', selected],
    enabled: !!selected,
    queryFn: async () => (await apiClient.get<Ticket>(`/admin/support/${selected}`)).data,
  });
  async function resolve() {
    if (!selected || busy) return;
    setBusy(true);
    try {
      await apiClient.put(`/admin/support/${selected}`, { status: 'Resolved' });
      await Promise.all([detail.refetch(), query.refetch()]);
      toast.success('Ticket resolved');
    } catch {
      toast.error('Unable to update ticket');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Support & contact</h1>
      {query.isPending && <p role="status">Loading support tickets…</p>}
      {query.isError && (
        <p role="alert">
          Unable to load tickets.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data?.tickets.length === 0 && <p>No support tickets yet.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {query.data?.tickets.map((ticket) => (
            <button
              key={ticket.id}
              onClick={() => setSelected(ticket.id)}
              className="block w-full rounded-2xl border border-primary/15 bg-background p-5 text-left"
            >
              <span className="font-semibold">{ticket.name}</span>
              <span className="ml-3 text-sm">
                {ticket.status} · {ticket.purpose}
              </span>
              <span className="mt-2 block break-all text-sm text-foreground/60">
                {ticket.email} · {new Date(ticket.createdAt).toLocaleDateString()}
              </span>
            </button>
          ))}
          {query.data && query.data.tickets.length > 0 && query.data.pagination.total > 20 && (
            <div className="flex gap-3">
              {page > 1 && (
                <Button variant="outline" onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
              )}
              {page * 20 < query.data.pagination.total && (
                <Button variant="outline" onClick={() => setPage(page + 1)}>
                  Next
                </Button>
              )}
            </div>
          )}
        </div>
        {selected && (
          <section className="space-y-4 rounded-2xl border border-primary/15 bg-background p-6">
            {detail.isPending && <p>Loading message…</p>}
            {detail.isError && <p role="alert">Unable to load this ticket.</p>}
            {detail.data && (
              <>
                <h2 className="font-semibold">{detail.data.name}</h2>
                <p className="break-all text-sm">{detail.data.email}</p>
                <p className="text-sm capitalize">
                  {detail.data.purpose}
                  {detail.data.organization ? ` · ${detail.data.organization}` : ''}
                </p>
                <p className="whitespace-pre-wrap break-words">{detail.data.message}</p>
                <Button disabled={busy || detail.data.status === 'Resolved'} onClick={resolve}>
                  Mark resolved
                </Button>
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
