'use client';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-5 px-6 py-20 text-center">
      <h1 className="font-serif text-3xl">Let’s try that again.</h1>
      <p className="max-w-md text-foreground/65">
        This page couldn’t load. Please try again in a moment.
      </p>
      <Button onClick={reset}>Try again</Button>
      <Link href="/" className="text-sm underline">
        Return to Soro
      </Link>
    </main>
  );
}
