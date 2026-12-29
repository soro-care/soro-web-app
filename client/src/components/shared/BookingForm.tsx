'use client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { bookingsAPI, type BookingModality } from '@/lib/api/bookings';
import { apiClient } from '@/lib/api/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type AvailableSlot = {
  id: string;
  date: string;
  day: string;
  startTime: string;
  endTime: string;
  professional: { id: string; name: string; counselorId?: string; specialization?: string };
};
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function localDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function BookingForm({ onComplete }: { onComplete?: () => void }) {
  const [date, setDate] = useState(localDate);
  const [slotId, setSlotId] = useState('');
  const [modality, setModality] = useState<BookingModality>('Audio');
  const [concern, setConcern] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['available-slots', date],
    enabled: Boolean(date),
    queryFn: async () => {
      const day = weekdays[new Date(`${date}T12:00:00`).getDay()];
      const response = await apiClient.get<{ data: AvailableSlot[] }>('/availability/slots/all', {
        params: { date, day },
      });
      return response.data.data.filter(
        (slot) => new Date(`${date}T${slot.startTime}:00+01:00`) > new Date(),
      );
    },
  });
  const slots = query.data ?? [];
  const selected = slots.find((slot) => slot.id === slotId);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !concern.trim()) return;
    setSaving(true);
    setError('');
    try {
      await bookingsAPI.createBooking({
        professionalId: selected.professional.id,
        date,
        startTime: selected.startTime,
        endTime: selected.endTime,
        modality,
        concern: concern.trim(),
        notes: notes.trim() || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['available-slots'] });
      setConfirmed(true);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } }).response?.data
        ?.message;
      setError(
        typeof message === 'string' ? message : 'We couldn’t book this session. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }
  if (confirmed)
    return (
      <div role="status" className="flex flex-col items-center gap-5 py-8 text-center">
        <CheckCircle2 className="size-12 text-primary dark:text-primary-200" />
        <h2 className="font-serif text-2xl">Your session request is in.</h2>
        <p className="max-w-sm text-sm leading-relaxed text-foreground/65">
          You can follow its status on the Sessions page. Your counselor will confirm the booking.
        </p>
        <Button asChild>
          <Link href="/sessions" onClick={onComplete}>
            View my sessions
          </Link>
        </Button>
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="booking-date">Choose a date</Label>
        <Input
          id="booking-date"
          type="date"
          min={localDate()}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setSlotId('');
          }}
          required
          disabled={saving}
        />
      </div>
      <fieldset disabled={saving}>
        <legend className="mb-3 text-sm font-semibold">Available sessions · WAT</legend>
        {query.isPending ? (
          <p role="status" className="flex items-center gap-2 py-5 text-sm">
            <Loader2 size={18} className="animate-spin" />
            Checking availability…
          </p>
        ) : query.isError ? (
          <p role="alert" className="rounded-xl bg-primary/5 p-4 text-sm">
            We couldn’t load availability.{' '}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => query.refetch()}
            >
              Try again
            </button>
          </p>
        ) : !slots.length ? (
          <p className="rounded-xl bg-primary/5 p-4 text-sm text-foreground/65">
            No sessions are available on this date. Try another day.
          </p>
        ) : (
          <div className="grid max-h-60 gap-2 overflow-y-auto sm:grid-cols-2">
            {slots.map((slot) => (
              <label
                key={slot.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm ${slot.id === slotId ? 'border-primary bg-primary/5' : 'border-primary/15'}`}
              >
                <input
                  type="radio"
                  name="booking-slot"
                  value={slot.id}
                  checked={slot.id === slotId}
                  onChange={() => setSlotId(slot.id)}
                  className="mt-1 accent-primary"
                />
                <span>
                  <span className="block font-semibold">
                    {slot.startTime} – {slot.endTime}
                  </span>
                  <span className="mt-1 block text-xs text-foreground/65">
                    {slot.professional.counselorId || slot.professional.name}
                  </span>
                  <span className="mt-1 block text-xs text-foreground/65">
                    {slot.professional.specialization || 'Counselor'}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <fieldset disabled={saving}>
        <legend className="mb-3 text-sm font-semibold">How would you like to connect?</legend>
        <div className="flex gap-5">
          {(['Audio', 'Video'] as const).map((value) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input
                className="accent-primary"
                type="radio"
                name="booking-modality"
                checked={modality === value}
                onChange={() => setModality(value)}
              />
              {value}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="booking-concern">What would you like support with?</Label>
        <Input
          id="booking-concern"
          value={concern}
          onChange={(e) => setConcern(e.target.value)}
          required
          maxLength={250}
          disabled={saving}
          placeholder="For example, managing study stress"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="booking-notes">
          Anything else? <span className="font-normal text-foreground/55">(optional)</span>
        </Label>
        <Textarea
          id="booking-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={2000}
          disabled={saving}
          className="resize-y rounded-xl"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <Button type="submit" disabled={!selected || !concern.trim() || saving} className="w-full">
        {saving ? <Loader2 size={18} className="animate-spin" /> : <CalendarDays size={18} />}
        {saving ? 'Requesting session…' : 'Request session'}
      </Button>
    </form>
  );
}
