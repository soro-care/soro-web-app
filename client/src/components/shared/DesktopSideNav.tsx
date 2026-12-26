'use client';
import { AvatarArt } from '@/components/experience/AvatarArt';
import { usePreferences } from '@/components/experience/shared';
import { clientNavigation, isActiveRoute } from '@/lib/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { HelpCircle, LogOut, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export function DesktopSideNav({ user }: { user: { name: string; avatar?: string } }) {
  const pathname = usePathname();
  const prefs = usePreferences();
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[280px] flex-col border-r border-primary/10 bg-background lg:flex">
      <Link href="/home" className="px-7 py-7 font-serif text-3xl font-semibold tracking-tight">
        Sọ̀rọ̀<span className="text-accent">.</span>
      </Link>
      <Link
        href="/profile"
        className="mx-4 flex min-w-0 items-center gap-3 rounded-2xl bg-primary/5 p-4"
      >
        <AvatarArt kind={prefs.data?.avatarKey} className="size-12 shrink-0" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="mt-1 text-xs text-foreground/60">Your personal space</p>
        </div>
      </Link>
      <nav aria-label="Main navigation" className="flex-1 space-y-2 overflow-y-auto px-4 py-7">
        {clientNavigation.map(({ href, icon: Icon, label }) => {
          const active = isActiveRoute(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${active ? 'bg-primary text-primary-foreground' : 'text-foreground/65 hover:bg-primary/5'}`}
            >
              <Icon size={19} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-primary/10 p-4">
        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-primary/5"
        >
          <User size={18} />
          My profile
        </Link>
        <Link
          href="/support"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-primary/5"
        >
          <HelpCircle size={18} />
          Help & support
        </Link>
        <button
          onClick={async () => {
            await logout();
            router.replace('/login');
          }}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
