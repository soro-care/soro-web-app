'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/new-input';
import { authAPI } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/stores/authStore';
import { otpSchema, type OTPInput } from '@/lib/validations/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

function VerifyOTPContent() {
  const [countdown, setCountdown] = useState(60);
  const canResend = countdown === 0;
  const [isResending, setIsResending] = useState(false);
  const [otpValues, setOtpValues] = useState(['', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const { verifyOTP, isLoading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const {
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<OTPInput>({
    resolver: zodResolver(otpSchema),
    defaultValues: { email, otp: '' },
  });

  // Countdown
  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [countdown]);

  // Auto-focus first input
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleOTPChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otpValues];
    next[index] = value.slice(-1);
    setOtpValues(next);
    setValue('otp', next.join(''));
    if (value && index < 3) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').slice(0, 4);
    if (!/^\d+$/.test(pasted)) return;
    const next = pasted.split('').concat(Array(4).fill('')).slice(0, 4);
    setOtpValues(next);
    setValue('otp', next.join(''));
    inputRefs.current[Math.min(pasted.length, 3)]?.focus();
  };

  const onSubmit = async (data: OTPInput) => {
    try {
      await verifyOTP(data);
      // Backend creates account but returns NO tokens — redirect to login
      router.push('/login');
    } catch {
      setOtpValues(['', '', '', '']);
      inputRefs.current[0]?.focus();
    }
  };

  const handleResend = async () => {
    if (!canResend || isResending) return;
    setIsResending(true);
    try {
      await authAPI.resendOTP(email);
      toast.success('New code sent! Check your email.');
      setCountdown(60);
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Failed to resend code.',
      );
    } finally {
      setIsResending(false);
    }
  };

  if (!email) {
    return (
      <div className="text-center space-y-4">
        <Mail className="w-16 h-16 mx-auto text-gray-400" />
        <h2 className="text-2xl font-bold">Email Required</h2>
        <p className="text-gray-600">Please start from the registration page.</p>
        <Link href="/register">
          <Button className="bg-primary text-primary-foreground">Go to Register</Button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <Link
          href="/register"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to register
        </Link>
        <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-6">
          <Mail className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-3xl font-bold text-center">Verify your email</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center">
          We sent a 4-digit code to <br />
          <span className="font-medium text-foreground">{email}</span>
        </p>
      </div>

      <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} className="space-y-6">
        <div className="space-y-2">
          <div className="flex gap-3 justify-center" onPaste={handlePaste}>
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
                className="w-14 h-16 text-center text-3xl font-bold tracking-widest"
                disabled={isLoading}
              />
            ))}
          </div>
          {errors.otp && <p className="text-sm text-red-600 text-center">{errors.otp.message}</p>}
        </div>

        <Button
          type="submit"
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-6 text-base font-medium rounded-xl disabled:opacity-70"
          disabled={isLoading || otpValues.join('').length !== 4}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying…
            </>
          ) : (
            'Verify Email'
          )}
        </Button>

        <div className="text-center text-sm">
          {canResend ? (
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="font-medium text-primary hover:text-primary/80 disabled:opacity-50"
            >
              {isResending ? 'Sending…' : 'Resend code'}
            </button>
          ) : (
            <span className="text-gray-600 dark:text-gray-400">
              Resend in <span className="font-medium text-foreground">{countdown}s</span>
            </span>
          )}
        </div>

        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
          <p className="text-xs text-blue-800 dark:text-blue-200 text-center leading-relaxed">
            <strong>Security Tip:</strong> Never share your code with anyone. SORO staff will never
            ask for your verification code.
          </p>
        </div>
      </form>
    </div>
  );
}

export default function VerifyOTPPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <VerifyOTPContent />
    </Suspense>
  );
}
