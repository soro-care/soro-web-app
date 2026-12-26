'use client';
import { adminAPI, type ModerationItem } from '@/lib/api/admin';
import { apiClient } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
export default function ModerationPage() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['moderation-queue', page],
    queryFn: () => adminAPI.getModerationQueue(page),
  });
  const [busy, setBusy] = useState(false);
  async function moderate(item: ModerationItem, approve: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      if (item.type === 'echo')
        await adminAPI.moderateContent(
          item.id,
          approve ? 'approve' : 'reject',
          approve ? undefined : 'Removed by moderator',
        );
      else if (approve)
        await apiClient.put(`/blog/comments/${item.id}/approve`, { approved: true });
      else await apiClient.delete(`/blog/comments/${item.id}`);
      await query.refetch();
      toast.success('Moderation saved');
    } catch {
      toast.error('Unable to save moderation');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Content moderation</h1>
      <p className="text-foreground/60">Review the next pending Echo stories and blog comments.</p>
      {query.isPending && <p role="status">Loading queue…</p>}
      {query.isError && (
        <p role="alert">
          Unable to load moderation.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data?.items.length === 0 && (
        <p className="rounded-2xl border p-6">No content awaiting review.</p>
      )}
      {query.data?.items.map((item) => (
        <article
          key={`${item.type}-${item.id}`}
          className="space-y-4 rounded-2xl border border-primary/15 bg-background p-6"
        >
          <p className="text-sm capitalize text-foreground/60">
            {item.type} · {item.reportCount} reports ·{' '}
            {new Date(item.flaggedAt).toLocaleDateString()}
          </p>
          <p className="whitespace-pre-wrap break-words">{item.content}</p>
          {item.reports?.map((r, i) => (
            <p key={i} className="rounded-xl bg-secondary p-3 text-sm">
              Report: {r.reason}
            </p>
          ))}
          <div className="flex gap-3">
            <Button disabled={busy} onClick={() => moderate(item, true)}>
              Approve
            </Button>
            <Button disabled={busy} variant="outline" onClick={() => moderate(item, false)}>
              Remove
            </Button>
          </div>
        </article>
      ))}
      {query.data &&
        query.data.items.length > 0 &&
        (query.data.hasPrevious || query.data.hasNext) && (
          <div className="flex items-center gap-3">
            {query.data.hasPrevious && (
              <Button variant="outline" onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
            )}
            <span>Page {page}</span>
            {query.data.hasNext && (
              <Button variant="outline" onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            )}
          </div>
        )}
    </div>
  );
}
