'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Lock, ArrowRight, Award, BookOpen, CalendarClock } from 'lucide-react';
import { psnAPI } from '@/lib/api/psn';
import { apiClient } from '@/lib/api/client';
import { useAuthStore } from '@/lib/stores/authStore';
import { AvatarArt } from '@/components/experience/AvatarArt';
import { ExperienceHeader, Loading, QueryError } from '@/components/experience/shared';
type Training = {
  total: number;
  completed: number;
  points: number;
  stage: string;
  certificate: { certificateId: string; issuedAt: string } | null;
  explanation: string;
};
export default function PsnPage() {
  const user = useAuthStore((s) => s.user);
  const application = useQuery({
    queryKey: ['psn-application', user?.id],
    queryFn: psnAPI.getMyApplication,
  });
  const availability = useQuery({
    queryKey: ['psn-availability'],
    queryFn: psnAPI.getStatus,
    retry: false,
  });
  const training = useQuery({
    queryKey: ['training', user?.id],
    queryFn: async () => (await apiClient.get<Training>('/wellbeing/training')).data,
  });
  const modules = useQuery({
    queryKey: ['psn-modules', user?.id],
    queryFn: psnAPI.getMyModules,
    enabled: !!user?.isPeerCounselor,
    retry: false,
  });
  const pct = training.data?.total
    ? Math.round((training.data.completed / training.data.total) * 100)
    : 0;
  return (
    <div className="experience-page max-w-5xl">
      <ExperienceHeader
        title="Peer support learning"
        subtitle="Learn to listen with care. Build skills, one meaningful step at a time."
      />
      <section className="blue-banner relative p-6 sm:p-9">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-blue-100">
              Your learning journey
            </p>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              {training.data?.stage || 'A place to begin'}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-blue-100">
              Become a trained Soro peer supporter through learning, practice and programme review.
              You don’t have to rush.
            </p>
          </div>
          <AvatarArt
            kind={pct === 100 ? 'bloom' : 'sun'}
            className="playful-decoration w-20 shrink-0 sm:w-32"
          />
        </div>
        <div className="mt-7 rounded-3xl border border-white/20 bg-white/10 p-5">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <strong className="text-3xl sm:text-4xl">{training.data?.points ?? '—'}</strong>
              <p className="mt-2 text-xs text-blue-100">learning points</p>
            </div>
            <div>
              <strong className="text-3xl sm:text-4xl">{training.data?.completed ?? '—'}</strong>
              <p className="mt-2 text-xs text-blue-100">modules complete</p>
            </div>
            <div>
              <strong className="text-3xl sm:text-4xl">{training.data?.total ?? '—'}</strong>
              <p className="mt-2 text-xs text-blue-100">total modules</p>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="Training completion"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-5 h-2.5 rounded-full bg-white/15"
          >
            <div className="h-full rounded-full bg-[#b1e1d6]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-3 text-xs text-blue-100">
            {pct}% complete · no streak pressure or penalties for taking a break
          </p>
        </div>
      </section>
      <section className="experience-card my-6">
        <h2 className="text-xl font-bold">Small milestones, real learning</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            ['Watch & reflect', '2 points per watched lesson', 'cloud'],
            ['Try the questions', '1 point for a pre-assessment', 'sprout'],
            ['Finish a module', '10 points per completed module', 'bloom'],
          ].map(([title, desc, kind]) => (
            <div key={title} className="rounded-2xl bg-secondary p-4">
              <AvatarArt kind={kind} className="mb-3 w-16" />
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-6 text-muted-foreground">
          Points come from your saved training progress. They are not money, clinical competence
          scores or public rankings.
        </p>
      </section>
      {application.isPending && <Loading />}
      {application.isError && <QueryError retry={application.refetch} />}
      {!user?.isPeerCounselor && application.data && (
        <section className="experience-card">
          <BookOpen className="mb-4 text-primary" />
          <h2 className="text-xl font-bold">
            {application.data.application
              ? 'Your application'
              : 'Join the peer supporter programme'}
          </h2>
          {application.data.application ? (
            <>
              <p className="mt-3 inline-block rounded-full bg-secondary px-4 py-2 text-sm font-semibold">
                {application.data.application.status}
              </p>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                {application.data.application.status === 'Accepted'
                  ? 'Your application is accepted. Training access opens after the programme team confirms enrollment.'
                  : application.data.application.status === 'Pending'
                    ? 'The team will review your application. This is not an automatic certification.'
                    : 'The team did not accept this application. You can still use the wellbeing tools and community.'}
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Practise listening, learn boundaries and safeguarding, and complete reviewed
                training. The team approves applications before course access.
              </p>
              {availability.data?.applicationsOpen ? (
                <Link href="/psn/apply" className="experience-button mt-5">
                  Apply to learn <ArrowRight size={17} />
                </Link>
              ) : (
                <div className="mt-5 rounded-2xl border border-border bg-muted/60 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <CalendarClock size={21} className="mt-0.5 shrink-0 text-muted-foreground" />
                    <div>
                      <h3 className="font-semibold">Applications opening soon</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        We’re preparing the next cohort. Before applications open, we’ll share the
                        dates, eligibility, time commitment, costs and support available so you can
                        decide with clear information.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="mt-4 min-h-11 w-full cursor-not-allowed rounded-full bg-muted px-5 font-semibold text-muted-foreground opacity-80 sm:w-auto"
                  >
                    Applications are closed
                  </button>
                  <Link
                    className="mt-3 inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4"
                    href="/support?purpose=psn"
                  >
                    Ask about the next cohort
                  </Link>
                </div>
              )}
            </>
          )}
        </section>
      )}
      {user?.isPeerCounselor && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Your learning path</h2>
          {modules.isPending && <Loading />}
          {modules.isError && <QueryError retry={modules.refetch} />}
          <div className="grid gap-4 sm:grid-cols-2">
            {modules.data?.modules.map((m, i) => (
              <article key={m.id} className="experience-card">
                <div className="flex items-start gap-4">
                  <AvatarArt
                    kind={['sprout', 'cloud', 'wave', 'moon', 'bloom'][i % 5]}
                    className="size-20 shrink-0"
                  />
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">
                      WEEK {m.weekNumber} · MODULE {i + 1}
                    </p>
                    <h3 className="mt-2 text-lg font-bold">{m.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {m.description || 'Learn, reflect and practise supporting others.'}
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  {m.isCompleted ? (
                    <span className="flex items-center gap-2 text-sm">
                      <CheckCircle2 size={18} className="text-primary" />
                      Milestone complete
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {m.videoWatched ? 'Lesson watched' : 'Lesson + reflection + questions'}
                    </span>
                  )}
                  {m.isUnlocked ? (
                    <Link className="experience-button" href={`/psn/modules/${m.id}`}>
                      {m.isCompleted ? 'Revisit' : 'Continue'}
                    </Link>
                  ) : (
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Lock size={15} />
                      Complete the previous module
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
          {modules.data && !modules.data.modules.length && (
            <p className="experience-card text-sm">
              Your course modules will appear when the programme team publishes them.
            </p>
          )}
        </section>
      )}
      <section className="experience-card mt-6">
        <Award className="mb-3 text-primary" />
        <h2 className="text-xl font-bold">Your programme certificate</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {training.data?.explanation ||
            'Complete the modules and assessments, then have your learning reviewed by the Soro programme team. This certificate is not a clinical licence or accredited professional qualification.'}
        </p>
        {training.data?.certificate ? (
          <Link href="/psn/certificate" className="experience-button mt-5">
            View my reviewed certificate
          </Link>
        ) : (
          <p className="mt-4 rounded-2xl bg-secondary p-4 text-sm">
            {pct === 100
              ? 'You’ve completed the modules. Contact the programme team for your learning review.'
              : 'Keep learning at your own pace. Review follows completion.'}{' '}
            <Link href="/support" className="underline">
              Contact the team
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
