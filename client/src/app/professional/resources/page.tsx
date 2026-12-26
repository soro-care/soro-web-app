'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, CalendarDays, NotebookPen, Sprout } from 'lucide-react';
import { psnAPI } from '@/lib/api/psn';
import { useAuthStore } from '@/lib/stores/authStore';
export default function ResourcesPage() {
  const user = useAuthStore((s) => s.user);
  const training = useQuery({
    queryKey: ['professional-training', user?.id],
    enabled: !!user?.isPeerCounselor,
    queryFn: psnAPI.getMyModules,
  });
  const tools = [
    {
      title: 'Session notes',
      description: 'Open an appointment to write or update its private, encrypted notes.',
      href: '/professional/sessions',
      icon: NotebookPen,
      external: false,
    },
    {
      title: 'Availability planner',
      description: 'Set bookable hours and manage the schedule your clients see.',
      href: '/professional/availability',
      icon: CalendarDays,
      external: false,
    },
    {
      title: 'Thought record',
      description: 'Explore the NHS guided thought-record exercise with your client.',
      href: 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/',
      icon: BookOpen,
      external: true,
    },
    {
      title: 'Grounding & stress skills',
      description: 'Open the World Health Organization’s illustrated self-help guide.',
      href: 'https://www.who.int/publications/i/item/9789240003927',
      icon: Sprout,
      external: true,
    },
  ];
  return (
    <div className="space-y-8">
      <header className="workspace-panel p-7 sm:p-10">
        <p className="text-xs uppercase tracking-[.2em] text-foreground/55">The resource studio</p>
        <h1 className="mt-3 font-semibold">Room to learn. Tools to care.</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-foreground/65">
          Practical resources for your sessions and a little support for your own practice.
        </p>
      </header>
      <section>
        <h2 className="mb-4 text-lg font-semibold">Your working toolkit</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {tools.map(({ title, description, href, icon: Icon, external }) => (
            <Link
              key={title}
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="workspace-panel group p-6 transition-transform hover:-translate-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-primary/5 p-3 text-primary dark:text-blue-200">
                  <Icon size={23} />
                </span>
                <ArrowUpRight size={18} className="text-foreground/40" />
              </div>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-foreground/65">{description}</p>
              <p className="mt-5 text-xs font-medium">
                {external ? 'Open trusted resource ↗' : 'Open tool →'}
              </p>
            </Link>
          ))}
        </div>
      </section>
      <section className="workspace-panel p-6">
        <h2 className="text-lg font-semibold">Peer learning</h2>
        {!user?.isPeerCounselor ? (
          <p className="mt-3 text-sm leading-6 text-foreground/65">
            Peer training is available after enrollment approval.{' '}
            <Link href="/psn" className="underline">
              Explore the Peer Support Network
            </Link>
            .
          </p>
        ) : (
          <>
            {training.isPending && (
              <p className="mt-4" role="status">
                Loading your learning progress…
              </p>
            )}
            {training.isError && (
              <p role="alert" className="mt-4">
                Could not load training.{' '}
                <button onClick={() => training.refetch()} className="underline">
                  Retry
                </button>
              </p>
            )}
            {training.data && (
              <>
                <p className="mt-3 text-sm text-foreground/60">
                  {training.data.stats.completedModules} of {training.data.stats.totalModules}{' '}
                  modules completed
                </p>
                <div className="mt-5 space-y-3">
                  {training.data.modules.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-foreground/10 p-4"
                    >
                      <div>
                        <h3 className="font-medium">{m.title}</h3>
                        <p className="mt-1 text-xs text-foreground/50">
                          Week {m.weekNumber} ·{' '}
                          {m.isCompleted ? 'Completed' : m.isUnlocked ? 'Available' : 'Locked'}
                        </p>
                      </div>
                      {m.isUnlocked && (
                        <Link
                          href={`/psn/modules/${m.id}`}
                          className="rounded-full bg-accent/30 px-4 py-2 text-sm"
                        >
                          Open module →
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
                {training.data.modules.length === 0 && (
                  <p className="mt-4 text-sm">
                    Your training modules will appear here when published.
                  </p>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
