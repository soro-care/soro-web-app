'use client';
import { ProfileExperience } from '@/components/experience/ProfileExperience';
import PageHeader from '@/components/shared/PageHeader';
import { AvatarArt } from '@/components/experience/AvatarArt';
import { usePreferences } from '@/components/experience/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTheme } from '@/hooks/useTheme';
import { apiClient } from '@/lib/api/client';
import { useAuthStore } from '@/lib/stores/authStore';
import type { User } from '@/types/auth';
import { ArrowUpRight, Loader2, LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

function ProfileForm({ user }: { user: User }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [mobile, setMobile] = useState(user.mobile || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const changed = name !== user.name || email !== user.email || mobile !== (user.mobile || '');
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiClient.put('/users/update', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
      });
      useAuthStore.getState().setUser({
        ...user,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
      });
      toast.success('Your profile has been updated.');
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } }).response?.data
        ?.message;
      setError(
        typeof message === 'string' ? message : 'We couldn’t save your profile. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <form
      onSubmit={save}
      className="rounded-3xl border border-primary/10 bg-background p-5 dark:border-white/10 sm:p-8"
    >
      <h2 className="text-lg font-semibold">Personal information</h2>
      <p className="mt-2 text-sm text-foreground/60">Keep your contact details up to date.</p>
      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="profile-name">Full name</Label>
          <Input
            id="profile-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-email">Email address</Label>
          <Input
            id="profile-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-phone">Phone number</Label>
          <Input
            id="profile-phone"
            type="tel"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            autoComplete="tel"
            disabled={saving}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <Button className="mt-7 w-full sm:w-auto" disabled={!changed || saving} type="submit">
        {saving && <Loader2 size={16} className="animate-spin" />}
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  );
}
export default function ProfilePage() {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const prefs = usePreferences();
  if (!user) return null;
  return (
    <div className="min-h-full bg-primary/3">
      <PageHeader title="Profile" />
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-8 sm:py-10">
        <div className="flex min-w-0 items-center gap-4">
          <AvatarArt kind={prefs.data?.avatarKey} className="size-16 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate font-serif text-2xl sm:text-3xl">
              Your space, {user.name.split(' ')[0]}.
            </h1>
            <p className="mt-2 text-sm text-foreground/60">
              Manage your account and make yourself at home.
            </p>
          </div>
        </div>
        <ProfileExperience />
        <ProfileForm key={user.id} user={user} />
        <section className="rounded-3xl border border-primary/10 bg-background p-5 dark:border-white/10 sm:p-8">
          <h2 className="text-lg font-semibold">Make it yours</h2>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Appearance</p>
              <p className="mt-1 text-sm text-foreground/60">Choose the theme that feels best.</p>
            </div>
            <Button variant="outline" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              {theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
            </Button>
          </div>
        </section>
        <section className="rounded-3xl border border-primary/10 bg-background p-5 dark:border-white/10 sm:p-8">
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} />
            <h2 className="text-lg font-semibold">Your account</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-foreground/60">
            For privacy questions, data requests, or help closing your account, contact the Soro
            support team.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/support">
                Contact support <ArrowUpRight size={16} />
              </Link>
            </Button>
            <Button
              variant="ghost"
              className="text-red-600 dark:text-red-400"
              onClick={async () => {
                await logout();
                router.replace('/login');
              }}
            >
              <LogOut size={17} />
              Sign out
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
