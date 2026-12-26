'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, HeartHandshake, Mail, Send, TriangleAlert } from 'lucide-react';
import { UnauthenticatedLayout } from '@/components/layout/UnauthenticatedLayout';
import { apiClient } from '@/lib/api/client';
export default function SupportPage() {
  const [purpose, setPurpose] = useState('support');
  const [form, setForm] = useState({ name: '', email: '', organization: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setStatus('');
    try {
      await apiClient.post('/users/contact', {
        ...form,
        organization: purpose === 'partnership' ? form.organization : undefined,
        purpose,
      });
      setStatus('success');
      setForm({ name: '', email: '', organization: '', message: '' });
    } catch {
      setStatus('error');
    } finally {
      setBusy(false);
    }
  }
  const input =
    'mt-2 w-full rounded-xl border border-foreground/15 bg-background px-4 py-3.5 text-base focus:outline-none focus:ring-2 focus:ring-primary';
  return (
    <UnauthenticatedLayout>
      <main className="px-5 pb-20 pt-[72px] sm:px-8 lg:pt-20">
        <section
          aria-label="Urgent support"
          className="sticky top-[72px] z-40 -mx-5 mb-8 border-y border-amber-300/80 bg-amber-100 px-5 py-3 text-amber-950 shadow-sm dark:border-amber-700/60 dark:bg-amber-950/70 dark:text-amber-50 sm:-mx-8 sm:px-8 lg:top-20"
        >
          <div className="mx-auto flex max-w-6xl flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-300/70 text-amber-950 dark:bg-amber-300/20 dark:text-amber-200">
                <TriangleAlert size={21} aria-hidden="true" />
              </span>
              <span className="sr-only">Need urgent support? Find trusted help now.</span>
              <div className="support-alert-marquee min-w-0 flex-1" aria-hidden="true">
                <div className="support-alert-track">
                  <span>Need urgent support? Find trusted help now. &nbsp;•&nbsp;</span>
                  <span>Need urgent support? Find trusted help now. &nbsp;•&nbsp;</span>
                </div>
              </div>
            </div>
            <Link
              href="/help-now"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold text-amber-950 underline decoration-amber-800/80 underline-offset-4 transition-colors hover:text-amber-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-950 dark:text-amber-100 dark:decoration-amber-200 dark:hover:text-white dark:focus-visible:outline-amber-200"
            >
              Find urgent help <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
        <header className="mx-auto max-w-3xl pt-5 text-center sm:pt-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/5 px-4 py-2 text-xs font-medium">
            <HeartHandshake size={16} /> We’re better, together.
          </span>
          <h1 className="mt-6 font-serif text-4xl tracking-tight sm:text-6xl">
            Let’s start a conversation.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-foreground/65">
            A question, a little guidance, or a shared vision? We’d love to hear from you. Connect
            with our team below.
          </p>
        </header>
        <section className="mx-auto mt-10 max-w-6xl">
          <div
            className="mx-auto mb-9 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-full border border-foreground/15 p-1.5"
            role="group"
            aria-label="Reason for contacting Soro"
          >
            {[
              ['support', 'Support'],
              ['enquiry', 'Enquiry'],
              ['partnership', 'Partnership'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={purpose === value}
                onClick={() => {
                  setPurpose(value);
                  setStatus('');
                }}
                className={`min-h-11 rounded-full px-4 text-sm font-semibold sm:px-6 ${purpose === value ? 'bg-primary text-primary-foreground' : 'text-foreground/60'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
            <aside className="relative min-h-80 overflow-hidden rounded-3xl bg-[#112e31] text-white">
              <Image
                src="/support-nature.jpg"
                alt="Warm sunlight filtering through green leaves"
                fill
                sizes="(max-width: 1023px) 100vw, 40vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c2529] via-[#0c2529]/60 to-transparent" />
              <div className="relative flex h-full min-h-80 flex-col justify-end p-7 sm:p-9">
                <p className="text-xs uppercase tracking-[.2em] text-blue-100">
                  A little connection goes a long way
                </p>
                <h2 className="mt-4 font-serif text-3xl">We’re here to listen.</h2>
                <p className="mt-4 text-sm leading-6 text-white/75">
                  For support, partnerships, or ideas that make care more accessible.
                </p>
                <a href="mailto:support@soro.care" className="mt-7 flex items-center gap-3 text-sm">
                  <Mail size={18} /> support@soro.care <ArrowUpRight size={16} />
                </a>
              </div>
            </aside>
            <form
              onSubmit={submit}
              className="rounded-3xl border border-foreground/10 bg-background p-6 shadow-[0_12px_45px_#123b6506] sm:p-9"
            >
              <h2 className="text-2xl font-semibold">
                {purpose === 'partnership'
                  ? 'Let’s build something meaningful.'
                  : purpose === 'enquiry'
                    ? 'What’s on your mind?'
                    : 'How can we help?'}
              </h2>
              <p className="mb-7 mt-3 text-sm leading-6 text-foreground/60">
                {purpose === 'partnership'
                  ? 'Tell us about your organization and how you’d like to work together.'
                  : 'Send our team a message. Please leave out passwords and sensitive health information.'}
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Your name
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    className={input}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>
                <label className="text-sm font-medium">
                  Email address
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    className={input}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </label>
              </div>
              {purpose === 'partnership' && (
                <label className="mt-5 block text-sm font-medium">
                  Organization
                  <input
                    maxLength={150}
                    autoComplete="organization"
                    className={input}
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  />
                </label>
              )}
              <label className="mt-5 block text-sm font-medium">
                Your message
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  className={input}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
              </label>
              <button
                disabled={busy}
                className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:bg-primary/80 disabled:opacity-60"
              >
                {busy ? 'Sending…' : 'Send message'}
                <Send size={17} />
              </button>
              {status === 'success' && (
                <p role="status" className="mt-5 rounded-xl bg-primary/5 p-4 text-sm">
                  Your message has been saved for the Soro team. Thank you for reaching out.
                </p>
              )}
              {status === 'error' && (
                <p role="alert" className="mt-5 text-sm text-red-600">
                  We couldn’t send your message. Your draft is still here; please try again.
                </p>
              )}
            </form>
          </div>
        </section>
        <p className="mt-10 text-center text-sm text-foreground/60">
          Looking for a conversation with a counselor?{' '}
          <Link className="underline" href="/sessions">
            Explore sessions
          </Link>
          .
        </p>
      </main>
    </UnauthenticatedLayout>
  );
}
