'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, Trash2, Check, Flame } from 'lucide-react';
import { AVATARS, AvatarArt } from './AvatarArt';
import { usePreferences } from './shared';
import { apiMessage, wellbeingAPI, type Preferences } from '@/lib/api/wellbeing';
import { apiClient } from '@/lib/api/client';
import { useAuthStore } from '@/lib/stores/authStore';
export function ProfileExperience() {
  const prefs = usePreferences(),
    cache = useQueryClient();
  const [choosing, setChoosing] = useState(false),
    [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false),
    [password, setPassword] = useState(''),
    [progress, setProgress] = useState('');
  const user = useAuthStore((s) => s.user?.id);
  const blocks = useQuery({
    queryKey: ['blocks', user],
    queryFn: async () =>
      (await apiClient.get<{ blocked: { id: string; alias: string } }[]>('/echo/blocks')).data,
  });
  const reflection = useQuery({
    queryKey: ['daily-challenge', user],
    queryFn: wellbeingAPI.dailyChallenge,
    enabled: Boolean(user),
  });
  const streak = reflection.data?.participationStreak ?? 0;
  const milestones = [3, 7, 14, 30, 60, 90, 100, 180, 365];
  const nextMilestone = milestones.find((milestone) => milestone > streak);
  const previousMilestone = [...milestones].reverse().find((milestone) => milestone <= streak) || 0;
  const streakProgress = nextMilestone
    ? ((streak - previousMilestone) / (nextMilestone - previousMilestone)) * 100
    : 100;
  async function update(data: Partial<Preferences>) {
    setBusy(true);
    try {
      await wellbeingAPI.updatePreferences(data);
      await cache.invalidateQueries({ queryKey: ['preferences'] });
      setChoosing(false);
      toast.success('Your preferences are saved.');
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function download() {
    setBusy(true);
    setProgress('Preparing your export…');
    try {
      const sections = (await apiClient.get<{ sections: string[] }>('/profile/export/sections'))
        .data.sections;
      const result: Record<string, unknown[]> = {};
      for (const section of sections) {
        result[section] = [];
        let page = 1;
        for (;;) {
          setProgress(`Exporting ${section} · page ${page}`);
          const r = (
            await apiClient.get<{ data: unknown[]; hasMore: boolean }>(
              `/profile/export/${section}`,
              { params: { page, limit: 100 } },
            )
          ).data;
          result[section].push(...r.data);
          if (!r.hasMore) break;
          page++;
        }
      }
      const blob = new Blob(
          [JSON.stringify({ exportedAt: new Date().toISOString(), ...result }, null, 2)],
          { type: 'application/json' },
        ),
        url = URL.createObjectURL(blob),
        link = document.createElement('a');
      link.href = url;
      link.download = 'soro-private-account-export.json';
      link.click();
      URL.revokeObjectURL(url);
      setProgress('Export ready. Keep the downloaded file private.');
    } catch (e) {
      setProgress('');
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.delete('/profile/account', { data: { password } });
      await useAuthStore.getState().logout(); // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/login');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function unblock(id: string) {
    try {
      await apiClient.delete(`/echo/blocks/${id}`);
      await cache.invalidateQueries({ queryKey: ['blocks'] });
    } catch (e) {
      toast.error(apiMessage(e));
    }
  }
  async function withdraw() {
    setBusy(true);
    try {
      await apiClient.delete('/wellbeing/research-consent');
      toast.success('Research readiness preference withdrawn for all your records.');
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <section className="experience-card text-center">
        <button
          aria-label="Choose your avatar"
          onClick={() => setChoosing((v) => !v)}
          className="mx-auto block rounded-[2rem]"
        >
          <AvatarArt kind={prefs.data?.avatarKey} className="w-36 sm:w-44" />
        </button>
        <h2 className="mt-3 text-xl font-bold">A character that feels like you</h2>
        <button className="experience-tab mt-3" onClick={() => setChoosing((v) => !v)}>
          Choose an avatar
        </button>
        {choosing && (
          <div className="mt-5 grid grid-cols-3 gap-3">
            {AVATARS.map((a) => (
              <button
                key={a}
                disabled={busy}
                aria-label={`Use ${a} avatar`}
                aria-pressed={prefs.data?.avatarKey === a}
                className="relative rounded-2xl border p-2"
                onClick={() => update({ avatarKey: a })}
              >
                <AvatarArt kind={a} className="mx-auto w-full max-w-24" />
                <span className="text-sm capitalize">{a}</span>
                {prefs.data?.avatarKey === a && (
                  <Check className="absolute top-2 right-2 size-5 text-primary" />
                )}
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="streak-profile-card" aria-labelledby="streak-profile-title">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="streak-profile-icon">
              <Flame size={21} />
            </span>
            <div>
              <h2 id="streak-profile-title" className="font-bold">
                Reflection streak
              </h2>
              <p className="text-xs text-muted-foreground">Optional daily check-ins</p>
            </div>
          </div>
          <p className="streak-profile-number">
            {streak}
            <span>days</span>
          </p>
        </div>
        <div
          className="streak-profile-track"
          role="meter"
          aria-label="Progress to next reflection milestone"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={streakProgress}
        >
          <span style={{ width: `${streakProgress}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>
            {nextMilestone ? `Next ${nextMilestone}-day milestone` : 'All milestones reached'}
          </span>
          {nextMilestone && <span>{nextMilestone - streak} to go</span>}
        </div>
        <div className="streak-milestones" aria-label="Reflection milestones">
          {milestones.map((milestone) => (
            <span
              key={milestone}
              data-earned={streak >= milestone}
              aria-label={`${milestone} days${streak >= milestone ? ', reached' : ''}`}
            >
              {milestone}
            </span>
          ))}
        </div>
      </section>
      <section className="experience-card">
        <h2 className="text-xl font-bold">Make it comfortable</h2>
        <div className="mt-4 divide-y">
          {[
            [
              'quietAppearance',
              'Quiet appearance',
              'Fewer decorative patterns and calmer visuals.',
            ],
            [
              'reducedMotion',
              'Reduce motion',
              'Keep the instructions; remove decorative animation.',
            ],
          ].map(([key, label, description]) => (
            <label key={key} className="flex min-h-20 items-center justify-between gap-5 py-4">
              <span>
                <span className="font-semibold">{label}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{description}</span>
              </span>
              <input
                type="checkbox"
                className="size-5 shrink-0"
                checked={!!prefs.data?.[key as keyof Preferences]}
                disabled={busy || prefs.isPending}
                onChange={(e) => update({ [key]: e.target.checked })}
              />
            </label>
          ))}
        </div>
      </section>
      <section className="experience-card">
        <h2 className="text-xl font-bold">Privacy & account</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Export your own data, including pseudonymous chats, journals, activities, community
          contributions and consent records. The export is downloaded only to your device.
        </p>
        <button className="experience-button mt-5" disabled={busy} onClick={download}>
          <Download size={17} />
          Download my data
        </button>
        {progress && (
          <p role="status" className="mt-3 text-sm">
            {progress}
          </p>
        )}
        <button
          className="mt-4 block min-h-11 text-sm text-primary underline"
          disabled={busy}
          onClick={withdraw}
        >
          Withdraw research readiness preference
        </button>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold">
            Blocked community members
          </summary>
          <ul className="mt-3 space-y-2">
            {blocks.data?.map((b) => (
              <li key={b.blocked.id} className="flex items-center justify-between gap-3 text-sm">
                <span>{b.blocked.alias}</span>
                <button className="experience-tab" onClick={() => unblock(b.blocked.id)}>
                  Unblock
                </button>
              </li>
            ))}
            {!blocks.data?.length && (
              <li className="text-sm text-muted-foreground">No blocked members.</li>
            )}
          </ul>
        </details>
        <button
          className="mt-6 flex min-h-11 items-center gap-2 text-sm text-destructive"
          onClick={() => setDeleting((v) => !v)}
        >
          <Trash2 size={17} />
          Delete my account
        </button>
        {deleting && (
          <form className="mt-4 rounded-2xl border border-destructive/30 p-4" onSubmit={remove}>
            <p className="text-sm leading-6">
              This permanently removes your live database account and associated personal records,
              including chat sessions and community posts. Export first if you want a copy. Existing
              bookings will be removed. External media and backups follow the retention policy.
            </p>
            <label className="mt-4 block text-sm font-semibold" htmlFor="delete-password">
              Confirm with your current password
            </label>
            <input
              id="delete-password"
              className="experience-input mt-2"
              autoComplete="current-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              maxLength={200}
            />
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                className="experience-button bg-destructive text-destructive-foreground"
                disabled={busy}
              >
                {busy ? 'Removing…' : 'Permanently delete my account'}
              </button>
              <button className="experience-tab" type="button" onClick={() => setDeleting(false)}>
                Keep my account
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
