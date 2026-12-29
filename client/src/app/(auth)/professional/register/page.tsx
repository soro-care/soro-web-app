'use client';

import { PasswordStrength } from '@/components/shared/PasswordStrength';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/new-input';
import { authAPI } from '@/lib/api/auth';
import { professionalRegisterSchema, type ProfessionalRegisterInput } from '@/lib/validations/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

export default function ProfessionalRegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
    setValue,
  } = useForm<z.input<typeof professionalRegisterSchema>, unknown, ProfessionalRegisterInput>({
    resolver: zodResolver(professionalRegisterSchema),
    defaultValues: { isPeerCounselor: false, agreeToTerms: false },
  });

  const password = useWatch({ control, name: 'password' });
  const agreeToTerms = useWatch({ control, name: 'agreeToTerms' });
  const isPeerCounselor = useWatch({ control, name: 'isPeerCounselor' });

  const onSubmit = async (data: ProfessionalRegisterInput) => {
    setIsLoading(true);
    try {
      await authAPI.registerProfessional({
        name: data.name,
        email: data.email,
        password: data.password,
        specialization: data.specialization,
        bio: data.bio,
        yearsOfExperience: data.yearsOfExperience,
        isPeerCounselor: data.isPeerCounselor,
      });
      setRegistered(true);
      toast.success('Registration submitted! You can now sign in.');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        'Registration failed.';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  if (registered) {
    return (
      <div className="text-center space-y-6 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-2">Account created!</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Your professional account is ready. You can now sign in to the portal.
          </p>
        </div>
        <Button
          onClick={() => router.push('/professional/login')}
          className="w-full bg-primary text-primary-foreground py-6 rounded-xl"
        >
          Sign in to Portal
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Stethoscope className="h-5 w-5 text-primary" />
        </div>
        <span className="text-sm font-medium text-primary uppercase tracking-wider">
          Professional Registration
        </span>
      </div>

      <div className="mb-6">
        <h2 className="text-3xl font-bold font-serif italic text-foreground">
          Join as a counselor
        </h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Already registered?{' '}
          <Link href="/professional/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      {/* Pre-auth notice */}
      <div className="mb-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-amber-800 dark:text-amber-200">
          <strong>Pre-authorization required.</strong> Your email must be approved by an admin
          before registration. Contact{' '}
          <a href="mailto:admin@sorocare.com" className="underline font-medium">
            admin@sorocare.com
          </a>{' '}
          if you haven&apos;t been approved.
        </p>
      </div>

      <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-5">
        {/* Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Full name / Title</Label>
          <Input
            id="name"
            type="text"
            placeholder="Dr. Jane Smith"
            {...register('name')}
            disabled={isLoading}
            className={errors.name ? 'border-red-500' : ''}
          />
          {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
        </div>

        {/* Email */}
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="dr.jane@example.com"
            {...register('email')}
            disabled={isLoading}
            className={errors.email ? 'border-red-500' : ''}
          />
          {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
        </div>

        {/* Specialization */}
        <div className="space-y-2">
          <Label htmlFor="specialization">Specialization</Label>
          <Input
            id="specialization"
            type="text"
            placeholder="Clinical Psychology, Counselling, etc."
            {...register('specialization')}
            disabled={isLoading}
            className={errors.specialization ? 'border-red-500' : ''}
          />
          {errors.specialization && (
            <p className="text-sm text-red-600">{errors.specialization.message}</p>
          )}
        </div>

        {/* Years of experience */}
        <div className="space-y-2">
          <Label htmlFor="yearsOfExperience">Years of experience</Label>
          <Input
            id="yearsOfExperience"
            type="number"
            min="0"
            max="50"
            placeholder="e.g. 5"
            {...register('yearsOfExperience')}
            disabled={isLoading}
          />
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <Label htmlFor="bio">Professional bio (optional)</Label>
          <textarea
            id="bio"
            className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-sm resize-none h-24 focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder="Brief description of your background and approach…"
            {...register('bio')}
            disabled={isLoading}
          />
          {errors.bio && <p className="text-sm text-red-600">{errors.bio.message}</p>}
        </div>

        {/* Peer counselor checkbox */}
        <div className="flex items-center gap-3">
          <Checkbox
            id="isPeerCounselor"
            checked={isPeerCounselor}
            onCheckedChange={(v) => setValue('isPeerCounselor', v as boolean)}
            disabled={isLoading}
          />
          <label
            htmlFor="isPeerCounselor"
            className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer"
          >
            I am joining as a peer counselor
          </label>
        </div>

        {/* Password */}
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Create a strong password"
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
          <PasswordStrength password={password || ''} />
        </div>

        {/* Confirm Password */}
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              className={`pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
              {...register('confirmPassword')}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
              aria-pressed={showConfirm}
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>
          )}
        </div>

        {/* Terms */}
        <div className="flex items-start gap-3">
          <Checkbox
            id="agreeToTerms"
            checked={agreeToTerms}
            onCheckedChange={(v) => setValue('agreeToTerms', v as boolean)}
            disabled={isLoading}
            className="mt-0.5"
          />
          <label
            htmlFor="agreeToTerms"
            className="text-sm leading-relaxed cursor-pointer text-gray-700 dark:text-gray-300"
          >
            I agree to the{' '}
            <Link
              href="/terms"
              className="text-primary font-medium hover:underline"
              target="_blank"
            >
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link
              href="/privacy"
              className="text-primary font-medium hover:underline"
              target="_blank"
            >
              Privacy Policy
            </Link>
          </label>
        </div>
        {errors.agreeToTerms && (
          <p className="text-sm text-red-600">{errors.agreeToTerms.message}</p>
        )}

        <Button
          type="submit"
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-6 text-base font-medium rounded-xl disabled:opacity-70"
          disabled={isLoading || !agreeToTerms}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account…
            </>
          ) : (
            'Create Professional Account'
          )}
        </Button>
      </form>
    </div>
  );
}
