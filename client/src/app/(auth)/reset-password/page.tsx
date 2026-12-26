'use client';

import { PasswordStrength } from '@/components/shared/PasswordStrength';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/new-input';
import { authAPI } from '@/lib/api/auth';
import { resetPasswordSchema, type ResetPasswordInput } from '@/lib/validations/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

function ResetPasswordContent() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
    setValue,
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) });

  const newPassword = useWatch({ control, name: 'newPassword' });

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleOTPChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otpValues];
    next[index] = value.slice(-1);
    setOtpValues(next);
    setValue('otp', next.join(''));
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').slice(0, 6);
    if (!/^\d+$/.test(pasted)) return;
    const next = pasted.split('').concat(Array(6).fill('')).slice(0, 6);
    setOtpValues(next);
    setValue('otp', next.join(''));
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const onSubmit = async (data: ResetPasswordInput) => {
    if (!email) {
      toast.error('Email is missing. Please restart the flow.');
      return;
    }
    setIsLoading(true);
    try {
      // Step 1 — exchange OTP for a short-lived tempToken
      const { tempToken } = await authAPI.verifyResetOTP(email, data.otp);
      // Step 2 — use tempToken to set the new password
      await authAPI.resetPassword(tempToken, data.newPassword, data.confirmPassword);
      setResetSuccess(true);
      toast.success('Password reset successful!');
      setTimeout(() => router.push('/login'), 2500);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        'Failed to reset password. Please check your code.';
      toast.error(message);
      setOtpValues(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  if (!email) {
    return (
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-bold">Session Expired</h2>
        <p className="text-gray-600">Please restart from the forgot password page.</p>
        <Link href="/forgot-password">
          <Button className="bg-primary text-primary-foreground">Go to Forgot Password</Button>
        </Link>
      </div>
    );
  }

  if (resetSuccess) {
    return (
      <div className="text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-2">Password reset!</h2>
          <p className="text-gray-600 dark:text-gray-400">Redirecting you to sign in…</p>
        </div>
        <Button
          onClick={() => router.push('/login')}
          className="bg-primary text-primary-foreground"
        >
          Sign in now
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <Link
          href="/forgot-password"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Link>
        <h2 className="text-3xl font-bold">Reset your password</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Enter the 6-digit code sent to{' '}
          <span className="font-medium text-foreground">{email}</span>
        </p>
      </div>

      <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-6">
        {/* OTP boxes */}
        <div className="space-y-2">
          <Label>Verification Code</Label>
          <div className="flex gap-2" onPaste={handlePaste}>
            {otpValues.map((value, index) => (
              <Input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={value}
                onChange={(e) => handleOTPChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-12 h-14 text-center text-2xl font-bold"
                disabled={isLoading}
              />
            ))}
          </div>
          {errors.otp && <p className="text-sm text-red-600">{errors.otp.message}</p>}
        </div>

        {/* New Password */}
        <div className="space-y-2">
          <Label htmlFor="newPassword">New password</Label>
          <div className="relative">
            <Input
              id="newPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a strong password"
              className={`pr-10 ${errors.newPassword ? 'border-red-500' : ''}`}
              {...register('newPassword')}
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
          {errors.newPassword && (
            <p className="text-sm text-red-600">{errors.newPassword.message}</p>
          )}
          <PasswordStrength password={newPassword || ''} />
        </div>

        {/* Confirm Password */}
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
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

        <Button
          type="submit"
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-6 text-base font-medium rounded-xl disabled:opacity-70"
          disabled={isLoading || otpValues.join('').length !== 6}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Resetting password…
            </>
          ) : (
            'Reset Password'
          )}
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
