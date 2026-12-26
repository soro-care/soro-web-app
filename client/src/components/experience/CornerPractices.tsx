'use client';

import Link from 'next/link';
import { ArrowRight, Clock3 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { AvatarArt } from './AvatarArt';
import { Loading, QueryError } from './shared';
import { wellbeingAPI } from '@/lib/api/wellbeing';

const ART = ['cloud', 'wave', 'sprout', 'sun', 'moon'] as const;

export function CornerPractices() {
  const catalog = useQuery({ queryKey: ['wellbeing-catalog'], queryFn: wellbeingAPI.catalog });

  if (catalog.isPending) return <Loading />;
  if (catalog.isError) return <QueryError retry={catalog.refetch} />;

  return (
    <div className="space-y-8">
      <section aria-labelledby="guided-tools-title">
        <div className="mb-4">
          <p className="corner-eyebrow">Try something small</p>
          <h2 id="guided-tools-title" className="mt-1 text-xl font-bold sm:text-2xl">
            Guided practices
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Follow a short, interactive practice at a pace that feels comfortable.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {catalog.data.activities.map((activity, index) => (
            <Link
              key={activity.key}
              href={`/tools/${activity.key}`}
              className="corner-practice-card group"
            >
              <AvatarArt kind={ART[index % ART.length]} className="size-[4.5rem] shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{activity.title}</span>
                <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                  {activity.description}
                </span>
                <span className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock3 size={14} aria-hidden="true" />
                  About {Math.max(1, Math.ceil(activity.seconds / 60))} min
                </span>
              </span>
              <ArrowRight
                className="shrink-0 text-primary transition-transform group-hover:translate-x-1"
                size={19}
              />
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="everyday-moments-title">
        <div className="mb-4">
          <p className="corner-eyebrow">Practise in your own way</p>
          <h2 id="everyday-moments-title" className="mt-1 text-xl font-bold sm:text-2xl">
            Everyday moments
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {catalog.data.scenarios.map((scenario, index) => (
            <Link
              key={scenario.key}
              href={`/tools/${scenario.key}`}
              className="corner-scenario-card group"
            >
              <AvatarArt kind={index % 2 ? 'bloom' : 'cloud'} className="mb-3 size-20" />
              <p className="text-xs font-semibold uppercase tracking-[.13em] text-primary">
                {scenario.setting}
              </p>
              <h3 className="mt-2 text-lg font-bold">{scenario.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{scenario.prompt}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Explore this moment <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
