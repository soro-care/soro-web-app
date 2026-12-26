import { useAuthStore } from '@/lib/stores/authStore';
import { localRedirect } from '@/lib/navigation';
import { getRoleDashboard } from '@/types/auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * @param requireAuth  – redirect to /login when true and user is not authenticated
 * @param redirectIfAuth – redirect to role dashboard when true and user IS authenticated (for login/register pages)
 */
export function useAuth(requireAuth = false, redirectIfAuth = false) {
  const { user, isAuthenticated, isLoading, isHydrated, logout, hydrateUser } = useAuthStore();
  const router = useRouter();

  // Rehydrate from server on first mount (validates token via /auth/me)
  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);

  useEffect(() => {
    if (!isHydrated || isLoading) return;

    if (requireAuth && !isAuthenticated) {
      router.replace('/login');
      return;
    }

    if (redirectIfAuth && isAuthenticated && user) {
      const target = localRedirect(new URLSearchParams(window.location.search).get('redirect'));
      router.replace(target || getRoleDashboard(user.role));
    }
  }, [isHydrated, requireAuth, redirectIfAuth, isAuthenticated, isLoading, user, router]);

  return { user, isAuthenticated, isLoading: isLoading || !isHydrated, logout };
}
