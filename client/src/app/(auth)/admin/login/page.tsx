'use client';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/new-input';
import { useAuthStore } from '@/lib/stores/authStore';
import { loginSchema, type LoginInput } from '@/lib/validations/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, error, clearError } = useAuthStore();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginInput) => {
    clearError();
    try {
      await login(data);
      const user = useAuthStore.getState().user;

      if (!user) return;

      if (user.role === 'ADMIN' || user.role === 'SUPERADMIN') {
        router.push('/dashboard');
      } else {
        // Not an admin — log them out and show error
        await useAuthStore.getState().logout();
        toast.error('Access denied. This portal is for administrators only.');
      }
    } catch {
      // Error handled in store
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Admin badge */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
          <ShieldAlert className="h-5 w-5 text-foreground" />
        </div>
        <span className="text-sm font-medium text-foreground uppercase tracking-wider">
          Admin Portal
        </span>
      </div>

      <div className="mb-8">
        <h2 className="text-3xl sm:text-4xl font-bold font-serif italic text-foreground">
          Administrator sign in
        </h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Sign in to care for your community.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="email">Admin email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="admin@sorocare.com"
            className={errors.email ? 'border-red-500' : ''}
            {...register('email')}
            disabled={isLoading}
          />
          {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              className={`pr-10 ${errors.password ? 'border-red-500' : ''}`}
              {...register('password')}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="text-sm text-red-600">{errors.password.message}</p>}
        </div>

        <Button
          type="submit"
          className="w-full bg-accent hover:bg-accent/80 text-[#143d3a] py-6 text-base font-medium rounded-xl disabled:opacity-70"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Authenticating…
            </>
          ) : (
            'Sign in to Admin Portal'
          )}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          ← Back to student login
        </Link>
      </div>

      <p className="mt-6 text-center text-xs text-foreground/50">
        Access is managed by your Soro super administrator.
      </p>
    </div>
  );
}
