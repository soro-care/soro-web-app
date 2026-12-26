'use client';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, LifeBuoy, Phone } from 'lucide-react';
import { wellbeingAPI } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
export function usePreferences() {
  const id = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ['preferences', id],
    queryFn: wellbeingAPI.preferences,
    enabled: !!id,
  });
}
export function ExperienceHeader({
  title,
  subtitle,
  back = '/home',
}: {
  title: string;
  subtitle?: string;
  back?: string;
}) {
  return (
    <header className="mb-7 flex items-start gap-3">
      <Link
        href={back}
        aria-label="Go back"
        className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-full border bg-card"
      >
        <ArrowLeft size={20} />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm leading-6 text-muted-foreground">{subtitle}</p>}
      </div>
      <UrgentHelpDialog className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary" />
    </header>
  );
}
export function QueryError({ retry }: { retry: () => unknown }) {
  return (
    <div role="alert" className="experience-card">
      <p>We couldn’t load this right now.</p>
      <button className="experience-button mt-3" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
export function Loading() {
  return (
    <p role="status" className="p-6 text-muted-foreground">
      Loading your space…
    </p>
  );
}
export function SupportLink() {
  return (
    <UrgentHelpDialog className="flex min-h-11 items-center gap-2 text-sm text-primary underline underline-offset-4">
      <LifeBuoy size={16} />
      Talk to someone / urgent support
    </UrgentHelpDialog>
  );
}

export function UrgentHelpDialog({
  className,
  children,
  label = 'Get support',
}: {
  className?: string;
  children?: ReactNode;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const resources = useQuery({
    queryKey: ['support-resources'],
    queryFn: wellbeingAPI.support,
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button type="button" aria-label={label} className={className} onClick={() => setOpen(true)}>
        {children || <LifeBuoy size={22} />}
      </button>
      <DialogContent className="urgent-help-dialog fixed inset-0 left-0 top-0 grid h-[100dvh] w-screen max-h-[100dvh] max-w-none translate-x-0 translate-y-0 grid-rows-[auto_1fr] gap-0 overflow-hidden rounded-none border-0 bg-background p-0 text-foreground sm:rounded-none">
        <header className="border-b border-border bg-background/95 px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] backdrop-blur sm:px-8">
          <div className="mx-auto max-w-3xl pr-12">
            <DialogTitle className="text-2xl font-bold tracking-tight sm:text-3xl">
              You can reach out
            </DialogTitle>
            <DialogDescription className="mt-2 leading-6">
              Immediate support and trusted places to talk.
            </DialogDescription>
          </div>
        </header>
        <div className="mx-auto w-full max-w-3xl space-y-4 overflow-y-auto px-5 py-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-7">
          <section className="experience-card border-primary/25 bg-secondary/60">
            <h2 className="text-lg font-bold">In immediate danger?</h2>
            <p className="mt-2 leading-7">
              Contact local emergency services or go to the nearest emergency department. If you
              can, stay with someone you trust and move away from anything you could use to hurt
              yourself.
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Soro AI, journals and community posts are not monitored live. We cannot dispatch
              emergency help.
            </p>
            <a href="tel:08008002000" className="experience-button mt-4">
              <Phone size={16} /> She Writes Woman · 0800 800 2000
            </a>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Published 24/7. The live line has not been tested; this number remains available if
              Soro is offline.
            </p>
          </section>

          {resources.isPending && (
            <p role="status" className="experience-card text-sm text-muted-foreground">
              Loading support options…
            </p>
          )}
          {resources.isError && (
            <section className="experience-card">
              <p className="font-semibold">More support options are temporarily unavailable.</p>
              <button
                type="button"
                className="experience-button mt-3"
                onClick={() => void resources.refetch()}
              >
                Try again
              </button>
              <a
                className="ml-4 inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                href="https://findahelpline.com/countries/ng"
                target="_blank"
                rel="noreferrer"
              >
                Find a Helpline Nigeria
              </a>
            </section>
          )}
          {resources.data?.resources.map((resource) => (
            <section key={resource.id} className="experience-card">
              <h2 className="text-lg font-bold">{resource.name}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{resource.description}</p>
              <p className="mt-3 text-sm font-semibold">{resource.hours}</p>
              <a
                className="experience-button mt-4"
                href={
                  resource.phone ? `tel:${resource.phone}` : (resource.url ?? resource.sourceUrl)
                }
                target={resource.phone ? undefined : '_blank'}
                rel={resource.phone ? undefined : 'noreferrer'}
              >
                {resource.phone ? <Phone size={16} /> : <ExternalLink size={16} />}
                {resource.phone || 'Open directory'}
              </a>
              <p className="mt-4 text-xs leading-5 text-muted-foreground">
                Source checked {resource.verifiedAt}. {resource.verification} Professional review:{' '}
                {resource.professionalReview}.
              </p>
              <a
                href={resource.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-xs underline underline-offset-4"
              >
                Official source
              </a>
            </section>
          ))}

          <div className="flex flex-wrap gap-3">
            <Link href="/sessions" className="experience-button">
              Book professional support
            </Link>
            <Link href="/support" className="experience-tab inline-flex items-center">
              Contact the Soro team
            </Link>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            Bookings and team messages are not emergency services. Connection and response times are
            not guaranteed.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
