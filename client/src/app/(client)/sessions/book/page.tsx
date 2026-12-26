import { BookingForm } from '@/components/shared/BookingForm';
import PageHeader from '@/components/shared/PageHeader';
export default function BookSessionPage() {
  return (
    <div>
      <PageHeader title="Book a session" />
      <div className="mx-auto w-full max-w-2xl p-4 sm:p-8">
        <div className="mb-7">
          <h1 className="font-serif text-2xl">Make time for yourself.</h1>
          <p className="mt-3 text-sm leading-relaxed text-foreground/65">
            Choose an available session and tell us what’s on your mind.
          </p>
        </div>
        <BookingForm />
      </div>
    </div>
  );
}
