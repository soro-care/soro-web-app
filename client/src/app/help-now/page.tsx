'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Phone, ExternalLink } from 'lucide-react';
import { wellbeingAPI } from '@/lib/api/wellbeing';
import { ExperienceHeader, Loading, QueryError } from '@/components/experience/shared';
export default function HelpNow() {
  const q = useQuery({ queryKey: ['support-resources'], queryFn: wellbeingAPI.support });
  return (
    <div className="experience-page max-w-4xl">
      <ExperienceHeader
        title="You can reach out"
        subtitle="Support is available without answering a survey or being flagged by a detector."
      />
      <div className="experience-card mb-5">
        <h2 className="text-xl font-bold">In immediate danger?</h2>
        <p className="mt-3 leading-7">
          Contact local emergency services or go to the nearest emergency department. If possible,
          stay with someone you trust and move away from anything you could use to hurt yourself.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Soro AI, journals and community posts are not continuously monitored. We cannot dispatch
          emergency help. Automated rules and models can miss urgent situations.
        </p>
        <a href="tel:08008002000" className="experience-button mt-4">
          <Phone size={16} />
          She Writes Woman · 0800 800 2000
        </a>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Published 24/7. Official website checked 10 October 2026; live line not tested and
          professional review pending. This number remains visible if the Soro API is unavailable.
        </p>
      </div>
      {q.isPending && <Loading />}
      {q.isError && (
        <>
          <QueryError retry={q.refetch} />
          <p className="mt-4">
            You can also check{' '}
            <a className="underline" href="https://findahelpline.com/countries/ng">
              Find a Helpline Nigeria
            </a>
            .
          </p>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {q.data?.resources.map((r) => (
          <section key={r.id} className="experience-card">
            <h2 className="text-lg font-bold">{r.name}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{r.description}</p>
            <p className="mt-3 text-sm font-semibold">{r.hours}</p>
            <a
              className="experience-button mt-4"
              href={r.phone ? `tel:${r.phone}` : r.url}
              target={r.phone ? undefined : '_blank'}
              rel="noreferrer"
            >
              {r.phone ? <Phone size={16} /> : <ExternalLink size={16} />}
              {r.phone || 'Open directory'}
            </a>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Source checked {r.verifiedAt}. {r.verification}. Professional review:{' '}
              {r.professionalReview}.
            </p>
            <a
              href={r.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-xs underline"
            >
              Official source
            </a>
          </section>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/sessions" className="experience-button">
          Book professional support
        </Link>
        <Link href="/support" className="experience-tab">
          Contact the Soro team
        </Link>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Booking and team messages are not emergency services. Published hours may change; phone
        connection and response times are not guaranteed.
      </p>
    </div>
  );
}
