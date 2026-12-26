'use client';
import { useMounted } from '@/hooks/useMounted';

import BottomNav from '@/components/shared/BottomNav';
import { DesktopSideNav } from '@/components/shared/DesktopSideNav';
import { SideDrawer } from '@/components/shared/SideDrawer';
import { Appearance } from '@/components/experience/Appearance';
import { useAuthStore } from '@/lib/stores/authStore';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const LOCKED_ROUTES = ['/safespace'];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const mounted = useMounted();
  const pathname = usePathname();
  const router = useRouter();

  const { user, isAuthenticated, hydrateUser, isLoading, isHydrated } = useAuthStore();

  // 1. On mount: verify token → load user
  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);

  // 2. If not auth after hydration: redirect to login
  useEffect(() => {
    if (isHydrated && !isLoading && !isAuthenticated) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [isHydrated, isLoading, isAuthenticated, router, pathname]);

  const isLocked = LOCKED_ROUTES.some((r) => pathname?.includes(r));

  if (!mounted || !isHydrated || isLoading || !user) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#EEF2F8] dark:bg-background">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // Build drawer user shape from real data
  const drawerUser = {
    name: user?.name ?? '',
    email: user?.email ?? '',
    avatar: user?.avatar,
    memberSince: user
      ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
      : '',
  };

  return (
    <Appearance><div className="min-h-[100dvh] flex text-foreground bg-background transition-colors duration-300">
      <DesktopSideNav user={drawerUser} />
      <SideDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} user={drawerUser} />

      <main
        className={[
          'flex-1 flex flex-col min-w-0 lg:pl-[280px]',
          isLocked
            ? 'chat-viewport h-[var(--app-viewport-height,100dvh)] overflow-hidden pb-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:pb-0'
            : 'min-h-[100dvh] pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0',
        ].join(' ')}
      >
        {children}
      </main>

      <BottomNav />
    </div></Appearance>
  );
}
