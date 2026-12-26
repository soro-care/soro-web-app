import { Button } from '@/components/ui/button';
import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="text-sm font-semibold tracking-widest text-primary dark:text-primary-200">
        SORO · 404
      </p>
      <h1 className="font-serif text-4xl">A little off the path.</h1>
      <p className="max-w-md text-foreground/65">
        We couldn’t find this page. Let’s get you somewhere familiar.
      </p>
      <Button asChild>
        <Link href="/">Back to Soro</Link>
      </Button>
    </main>
  );
}
