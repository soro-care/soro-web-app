'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';

function RestoreLoginSession() {
  useAuth(false, true);
  return null;
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const admin = path.startsWith('/admin');
  const pro = path.startsWith('/professional');
  return (
    <main
      className={`${admin ? 'admin-workspace' : ''} min-h-dvh bg-background p-4 sm:p-7 lg:grid lg:grid-cols-2 lg:gap-8`}
    >
      {path.endsWith('/login') && <RestoreLoginSession />}
      <section
        className={`auth-pattern relative hidden min-h-[calc(100dvh-3.5rem)] flex-col overflow-hidden rounded-[2rem] p-10 text-white lg:flex xl:p-14 ${admin ? 'bg-[#112e31]' : 'bg-[#06366b]'}`}
      >
        <Link
          href="/"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
        >
          <ArrowLeft size={17} aria-hidden="true" /> Home
        </Link>
        <div
          className="relative mx-auto my-auto flex min-h-80 w-full max-w-sm items-center justify-center py-12"
          aria-hidden="true"
        >
          <div className="absolute h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute h-64 w-64 rounded-full border border-white/20" />
          <div className="auth-orbit relative h-64 w-64 rotate-[-5deg] rounded-[3rem] bg-[#f4f8fc] p-8 shadow-2xl">
            <Image
              src="/community.png"
              alt=""
              fill
              sizes="256px"
              className="object-contain p-8"
              priority
            />
          </div>
          <span className="absolute bottom-8 right-0 rotate-6 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm backdrop-blur">
            Better, together.
          </span>
          <Sparkles className="absolute left-2 top-8 text-[#cee5ff]" size={28} />
        </div>
        <div className="max-w-lg">
          <p className="mb-4 text-xs uppercase tracking-[.22em] text-[#d7eaff]">
            {admin
              ? 'Thoughtful care, behind the scenes'
              : pro
                ? 'Your practice. More connected.'
                : 'A softer place to land.'}
          </p>
          <h2 className="font-serif text-4xl leading-tight xl:text-5xl">
            {admin
              ? 'Small actions. A stronger community.'
              : pro
                ? 'Support others. Feel supported, too.'
                : 'Every mind deserves a little care.'}
          </h2>
          <p className="mt-5 max-w-md text-sm leading-7 text-white/65">
            {admin
              ? 'Bring people, stories, and care together in one considered workspace.'
              : pro
                ? 'Make room for meaningful conversations, with your schedule and session tools in one place.'
                : 'Reflect, connect, and take your next step at your own pace. You don’t have to figure it all out alone.'}
          </p>
        </div>
        <div className="mt-10 flex justify-between text-xs text-white/45">
          <span>© {new Date().getFullYear()} Soro</span>
          <Link href="/support" className="text-[#d7eaff]">
            We’re here to help ↗
          </Link>
        </div>
      </section>
      <section className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-2 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-8 inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/15 bg-primary/[0.035] px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 dark:text-primary-200 lg:hidden"
          >
            <ArrowLeft size={17} aria-hidden="true" /> Home
          </Link>
          {children}
        </div>
      </section>
    </main>
  );
}
