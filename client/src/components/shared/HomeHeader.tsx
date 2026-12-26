'use client';
import { useMounted } from '@/hooks/useMounted';

import { AvatarArt } from '@/components/experience/AvatarArt';
import { usePreferences } from '@/components/experience/shared';
import { Bell, Menu, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';

interface HomeHeaderProps {
  onMenu: () => void;
}

export default function HomeHeader({ onMenu }: HomeHeaderProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = useMounted();
  const prefs=usePreferences();

  const isDark = mounted && (resolvedTheme === 'dark' || theme === 'dark');

  return (
    <header className="lg:hidden sticky top-0 z-40 bg-background dark:border-white/5">
      <div className="flex items-center justify-between px-3 py-3">
        {/* Left: hamburger + avatar */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenu}
            aria-label="Open menu"
            className="w-10 h-10 rounded-full flex items-center justify-center text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <Menu className="w-[22px] h-[22px]" />
          </button>

          <Link href="/profile" aria-label="Your profile">
            <AvatarArt kind={prefs.data?.avatarKey} className="size-11"/>
          </Link>
        </div>

        {/* Right: theme toggle + notifications */}
        <div className="flex items-center gap-2">
          {/* Dark / Light toggle */}
          <button
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label="Toggle theme"
            className="w-10 h-10 rounded-full bg-white dark:bg-primary-900 border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-600 dark:text-gray-300 shadow-sm hover:shadow-md transition-all"
          >
            {mounted ? (
              isDark ? (
                <Sun className="w-[18px] h-[18px]" />
              ) : (
                <Moon className="w-[18px] h-[18px]" />
              )
            ) : (
              <span className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* Notifications */}
          <Link
            href="/sessions"
            aria-label="View sessions"
            className="relative w-10 h-10 rounded-full bg-white dark:bg-primary-900 border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-600 dark:text-gray-300 shadow-sm hover:shadow-md transition-all"
          >
            <Bell className="w-[18px] h-[18px]" />

          </Link>
        </div>
      </div>
    </header>
  );
}
