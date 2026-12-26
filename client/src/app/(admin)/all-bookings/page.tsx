'use client';
import { adminAPI } from '@/lib/api/admin';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
export default function AdminBookingsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ['admin-bookings', status, page],
    queryFn: () => adminAPI.getAllBookings({ status: status || undefined, page, limit: 20 }),
  });
  async function update(id: string, next: string) {
    if (busy || !window.confirm(`Mark this booking ${next.toLowerCase()}?`)) return;
    setBusy(true);
    try {
      await adminAPI.updateBookingStatus(id, next);
      await query.refetch();
      toast.success('Booking updated');
    } catch {
      toast.error('Unable to update this booking');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">All bookings</h1>
      <label className="flex items-center gap-3">
        Status
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-xl border bg-background p-3"
        >
          <option value="">All</option>
          {['Pending', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled'].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      {query.isPending && <p role="status">Loading bookings…</p>}
      {query.isError && (
        <p role="alert">
          Unable to load bookings.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data?.bookings.length === 0 && <p>No matching bookings.</p>}
      <div className="space-y-3">
        {query.data?.bookings.map((booking) => (
          <article
            key={booking.id}
            className="space-y-3 rounded-2xl border border-primary/15 bg-background p-5"
          >
            <h2 className="font-semibold">
              {booking.user?.name || 'Client'} with {booking.professional?.name || 'Counselor'}
            </h2>
            <p className="text-sm text-foreground/60">
              {new Date(booking.date).toLocaleDateString()} · {booking.startTime}–{booking.endTime}{' '}
              WAT · {booking.modality}
            </p>
            <p className="text-sm">{booking.status}</p>
            <div className="flex flex-wrap gap-3">
              {['Pending', 'Confirmed', 'Rescheduled'].includes(booking.status) && (
                <Button
                  disabled={busy}
                  variant="outline"
                  onClick={() => update(booking.id, 'Cancelled')}
                >
                  Cancel booking
                </Button>
              )}
              {booking.status === 'Confirmed' && (
                <Button disabled={busy} onClick={() => update(booking.id, 'Completed')}>
                  Mark completed
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
      {query.data && query.data.bookings.length > 0 && query.data.total > 20 && (
        <div className="flex items-center gap-3">
          {page > 1 && (
            <Button variant="outline" onClick={() => setPage(page - 1)}>
              Previous
            </Button>
          )}
          <span className="text-sm">Page {page}</span>
          {page * 20 < query.data.total && (
            <Button variant="outline" onClick={() => setPage(page + 1)}>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
