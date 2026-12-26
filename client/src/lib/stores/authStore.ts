import { authAPI } from '@/lib/api/auth';
import axios from 'axios';
import type { AuthState, LoginData, OTPVerifyData, RegisterData, User } from '@/types/auth';
import { toast } from 'sonner';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useSurveyStore } from './surveyStore';
let hydration: Promise<void> | null = null;

function setAuthCookie(maxAge: number) {
  if (typeof document !== 'undefined') {
    document.cookie = `soro_auth=1; path=/; max-age=${maxAge}; SameSite=Lax`;
  }
}

function clearAuthCookie() {
  if (typeof document !== 'undefined') {
    document.cookie = 'soro_auth=; path=/; max-age=0';
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isHydrated: false,
      error: null,

      setUser: (user) => set({ user, isAuthenticated: !!user }),
      clearError: () => set({ error: null }),

      // ── Hydrate user from /auth/me (called on app boot) ──────────────────
      hydrateUser: async () => {
        if (get().isHydrated) return;
        if (hydration) return hydration;
        hydration = (async () => {
          const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
          if (!token) {
            clearAuthCookie();
            set({ user: null, isAuthenticated: false, isHydrated: true });
            return;
          }
          try {
            const { data } = await authAPI.getCurrentUser();
            setAuthCookie(7 * 24 * 60 * 60);
            set({ user: data as User, isAuthenticated: true, error: null });
          } catch (error) {
            if (
              axios.isAxiosError(error) &&
              (!error.response || error.response.status >= 500 || error.response.status === 429)
            ) {
              // Keep credentials for recovery, but do not treat a cached profile as verified.
              set({
                user: null,
                isAuthenticated: false,
                error:
                  'We could not verify your session right now. Please refresh and try again shortly.',
              });
              return;
            }
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            clearAuthCookie();
            set({ user: null, isAuthenticated: false });
          } finally {
            set({ isHydrated: true });
          }
        })();
        try {
          await hydration;
        } finally {
          hydration = null;
        }
      },

      // ── Register (sends OTP, no session created) ──────────────────────────
      register: async (data: RegisterData) => {
        set({ isLoading: true, error: null });
        try {
          await authAPI.register(data);
          toast.success('OTP sent! Check your email.');
        } catch (err: unknown) {
          const message =
            (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
            'Registration failed. Please try again.';
          set({ error: message });
          toast.error(message);
          throw err;
        } finally {
          set({ isLoading: false });
        }
      },

      // ── Verify OTP (creates account, no tokens returned) ──────────────────
      verifyOTP: async (data: OTPVerifyData) => {
        set({ isLoading: true, error: null });
        try {
          await authAPI.verifyOTP(data);
          toast.success('Account verified! Please sign in.');
          // Backend does NOT return tokens here — user must log in next
        } catch (err: unknown) {
          const message =
            (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
            'Verification failed. Please check your code.';
          set({ error: message });
          toast.error(message);
          throw err;
        } finally {
          set({ isLoading: false });
        }
      },

      // ── Login ─────────────────────────────────────────────────────────────
      login: async (data: LoginData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authAPI.login(data);
          // response shape: { message, data: { user, accessToken, refreshToken } }
          const { user, accessToken, refreshToken } = response.data;

          if (typeof window !== 'undefined') {
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', refreshToken);
          }

          // Set a non-httpOnly cookie so Next.js middleware can detect auth
          setAuthCookie(7 * 24 * 60 * 60); // 7 days

          useSurveyStore.setState({ hasSurvey: null });
          set({ user: user as User, isAuthenticated: true, isHydrated: true });
          toast.success(`Welcome back, ${user.name}!`);
        } catch (err: unknown) {
          const message =
            (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
            'Invalid credentials. Please try again.';
          set({ error: message });
          toast.error(message);
          throw err;
        } finally {
          set({ isLoading: false });
        }
      },

      // ── Logout ────────────────────────────────────────────────────────────
      logout: async () => {
        try {
          await authAPI.logout();
        } catch {
          // Logout best-effort — always clear client state
        } finally {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
          }
          clearAuthCookie();
          useSurveyStore.setState({ hasSurvey: null });
          set({ user: null, isAuthenticated: false, isHydrated: true, error: null });
          toast.info('You have been signed out.');
        }
      },
    }),
    {
      name: 'soro-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
