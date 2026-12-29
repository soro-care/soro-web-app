'use client';

import { apiClient } from '@/lib/api/client';
import { useParams } from 'next/navigation';
import { useState } from 'react';

export default function SessionRoomPage() {
  const { id } = useParams<{ id: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function join() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await apiClient.post<{ url: string }>(
        `/bookings/${encodeURIComponent(id)}/join`,
      );
      const url = new URL(data.url);
      if (
        url.protocol !== 'https:' ||
        !(url.hostname === 'whereby.com' || url.hostname.endsWith('.whereby.com'))
      )
        throw new Error('Invalid room');
      window.location.assign(url.toString());
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } }).response?.data
        ?.message;
      setError(
        typeof message === 'string'
          ? message
          : 'Could not open the room. Please sign in and try again.',
      );
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-background px-5 text-foreground">
      <section className="w-full max-w-md rounded-3xl border border-primary/15 bg-primary/5 p-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Soro sessions
        </p>
        <h1 className="mt-3 font-serif text-3xl">Join your session</h1>
        <p className="mt-3 text-sm leading-6 text-foreground/70">
          Your call opens in Whereby. Allow microphone access and turn your camera off for audio
          only. Your counselor will admit you to the private room.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          onClick={join}
          className="mt-6 w-full rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? 'Opening…' : 'Continue to call'}
        </button>
        <button
          onClick={() => window.history.back()}
          className="mt-3 w-full rounded-full px-5 py-3 text-sm font-semibold"
        >
          Go back
        </button>
      </section>
    </main>
  );
}
