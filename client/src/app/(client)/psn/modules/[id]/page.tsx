'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { psnAPI } from '@/lib/api/psn';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, CheckCircle2, ExternalLink, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

function ReflectionForm({
  moduleId,
  before,
  onSaved,
}: {
  moduleId: string;
  before: boolean;
  onSaved: () => Promise<void>;
}) {
  const [answer, setAnswer] = useState('');
  const mutation = useMutation({
    mutationFn: () =>
      psnAPI.submitAssessment(moduleId, {
        isPreAssessment: before,
        essayAnswers: [
          { questionId: before ? 'pre-reflection' : 'post-reflection', answer: answer.trim() },
        ],
      }),
    onSuccess: async (result) => {
      toast.success(result.moduleCompleted ? 'Module completed.' : 'Reflection saved.');
      await onSaved();
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (answer.trim().length >= 20) mutation.mutate();
  }
  const id = before ? 'pre-reflection' : 'post-reflection';
  return (
    <form onSubmit={submit} className="space-y-4">
      <label htmlFor={id} className="block font-medium leading-relaxed">
        {before
          ? 'What do you already know about this topic, and what would you like to learn?'
          : 'What did you learn, and how could you apply it in a peer support conversation?'}
      </label>
      <Textarea
        id={id}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        minLength={20}
        maxLength={10000}
        required
        rows={5}
        className="min-h-36"
        aria-describedby={`${id}-hint`}
        disabled={mutation.isPending}
      />
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        Write at least 20 characters. Your reflection is saved to your learning progress.
      </p>
      {mutation.isError && (
        <p role="alert" className="text-sm text-destructive">
          We couldn’t save your reflection. Your text is still here; please try again.
        </p>
      )}
      <Button type="submit" disabled={mutation.isPending || answer.trim().length < 20}>
        {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
        {mutation.isPending ? 'Saving…' : 'Save reflection'}
      </Button>
    </form>
  );
}

function videoLink(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export default function PSNModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const queryKey = ['psn-module', id];
  const { data, isPending, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => psnAPI.getModuleDetails(id),
    retry: false,
  });
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      queryClient.invalidateQueries({ queryKey: ['psn-modules'] }),
      queryClient.invalidateQueries({ queryKey: ['training'] }),
    ]);
  };
  const video = useMutation({ mutationFn: () => psnAPI.markVideoWatched(id), onSuccess: refresh });
  const mod = data?.module;
  const progress = data?.progress;
  const preComplete = Boolean(progress?.preAssessment);
  const postComplete = Boolean(progress?.postAssessment);
  const href = videoLink(mod?.videoUrl);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
      <Button asChild variant="ghost" className="mb-6">
        <Link href="/psn">
          <ArrowLeft className="size-4" /> Back to your learning
        </Link>
      </Button>
      {isPending ? (
        <div role="status" className="flex items-center gap-3 py-16">
          <Loader2 className="size-5 animate-spin" /> Loading your module…
        </div>
      ) : isError || !mod ? (
        <div className="rounded-3xl border bg-card p-6 sm:p-10">
          <h1 className="text-2xl font-serif">This module isn’t available right now.</h1>
          <p className="mt-3 text-muted-foreground">
            It may be locked, or we couldn’t reach the service. Return to your learning to check
            access, or try again.
          </p>
          <Button onClick={() => void refetch()} className="mt-6">
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <header className="rounded-3xl border border-primary/15 bg-primary/5 p-6 sm:p-10">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-primary dark:text-primary-300">
              <BookOpen className="size-4" /> Week {mod.weekNumber} · Module {mod.order}
            </p>
            <h1 className="break-words font-serif text-3xl leading-tight sm:text-4xl">
              {mod.title}
            </h1>
            {mod.description && (
              <p className="mt-4 leading-relaxed text-muted-foreground">{mod.description}</p>
            )}
            {progress?.completed && (
              <p className="mt-4 flex items-center gap-2 font-medium">
                <CheckCircle2 className="size-5 text-primary" /> Module completed
              </p>
            )}
          </header>
          <section
            className="rounded-3xl border bg-card p-6 sm:p-8"
            aria-labelledby="before-heading"
          >
            <h2 id="before-heading" className="mb-4 text-xl font-semibold">
              1. Before you begin
            </h2>
            {preComplete ? (
              <p className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="size-5 shrink-0" /> Your opening reflection is saved.
              </p>
            ) : (
              <ReflectionForm key={`${id}-pre`} moduleId={id} before onSaved={refresh} />
            )}
          </section>
          <section
            className="rounded-3xl border bg-card p-6 sm:p-8"
            aria-labelledby="lesson-heading"
          >
            <h2 id="lesson-heading" className="mb-4 text-xl font-semibold">
              2. Explore the lesson
            </h2>
            <div className="whitespace-pre-wrap break-words leading-relaxed text-muted-foreground">
              {mod.content}
            </div>
            {href && (
              <Button asChild variant="outline" className="mt-6">
                <a href={href} target="_blank" rel="noopener noreferrer">
                  Watch the lesson <ExternalLink className="size-4" />
                </a>
              </Button>
            )}
            {progress?.videoWatched ? (
              <p className="mt-6 flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="size-5" /> Lesson reviewed
              </p>
            ) : (
              <div className="mt-6 border-t pt-6">
                <p className="mb-3 text-sm text-muted-foreground">
                  {preComplete
                    ? 'When you have finished the lesson, confirm below to continue.'
                    : 'Save your opening reflection before continuing.'}
                </p>
                <Button disabled={!preComplete || video.isPending} onClick={() => video.mutate()}>
                  {video.isPending ? 'Saving…' : 'I’ve finished the lesson'}
                </Button>
                {video.isError && (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    Progress wasn’t saved. Please try again.
                  </p>
                )}
              </div>
            )}
          </section>
          <section
            className="rounded-3xl border bg-card p-6 sm:p-8"
            aria-labelledby="after-heading"
          >
            <h2 id="after-heading" className="mb-4 text-xl font-semibold">
              3. Reflect on your learning
            </h2>
            {postComplete ? (
              <p className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="size-5 shrink-0" /> Your closing reflection is saved.
              </p>
            ) : preComplete && progress?.videoWatched ? (
              <ReflectionForm key={`${id}-post`} moduleId={id} before={false} onSaved={refresh} />
            ) : (
              <p className="text-muted-foreground">
                Complete the steps above to add your closing reflection.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
