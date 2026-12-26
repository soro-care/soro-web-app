import { z } from 'zod';

// Matches backend: 8+ chars, upper, lower, digit, special char
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[a-z]/, 'Must include a lowercase letter')
  .regex(/[A-Z]/, 'Must include an uppercase letter')
  .regex(/[0-9]/, 'Must include a number')
  .regex(/[@$!%*?&]/, 'Must include a special character (@$!%*?&)');

// Accept any valid email address and normalize it for account creation.
const emailSchema = z
  .string()
  .trim()
  .email('Invalid email address')
  .transform((v) => v.trim().toLowerCase());

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name is too long')
      .regex(/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens and apostrophes'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    agreeToTerms: z.boolean().refine((v) => v === true, {
      message: 'You must agree to the Terms & Privacy Policy',
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .toLowerCase()
    .transform((v) => v.trim()),
  password: z.string().min(1, 'Password is required'),
});

export const otpSchema = z.object({
  email: z.string().trim().email(),
  otp: z
    .string()
    .length(4, 'Enter the 4-digit code')
    .regex(/^\d{4}$/, 'Code must be numeric'),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .toLowerCase()
    .transform((v) => v.trim()),
});

export const resetPasswordSchema = z
  .object({
    otp: z
      .string()
      .length(6, 'Enter the 6-digit code')
      .regex(/^\d{6}$/, 'Code must be numeric'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const professionalRegisterSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z
      .string()
      .trim()
      .email('Invalid email address')
      .toLowerCase()
      .transform((v) => v.trim()),
    password: passwordSchema,
    confirmPassword: z.string(),
    specialization: z.string().min(2, 'Specialization is required'),
    bio: z
      .union([z.literal(''), z.string().min(50, 'Bio must be at least 50 characters')])
      .optional(),
    yearsOfExperience: z.coerce
      .number()
      .min(0, 'Must be 0 or more')
      .max(50, 'Must be 50 or less')
      .optional(),
    isPeerCounselor: z.boolean().default(false),
    agreeToTerms: z.boolean().refine((v) => v === true, {
      message: 'You must agree to the Terms & Privacy Policy',
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OTPInput = z.infer<typeof otpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ProfessionalRegisterInput = z.infer<typeof professionalRegisterSchema>;
