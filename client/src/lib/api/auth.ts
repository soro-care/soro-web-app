/**
 * Backend response shapes:
 *  POST /auth/register          → { message, nextStep }
 *  POST /auth/verify-otp        → { message, data: { id, name, email, username } }
 *  POST /auth/login             → { message, data: { user, accessToken, refreshToken } }
 *  POST /auth/forgot-password   → { message }
 *  POST /auth/verify-reset-otp  → { message, tempToken }
 *  POST /auth/reset-password    → { message }
 *  GET  /auth/me                → { message, data: User }
 */

import { apiClient } from './client';

// ─── Types ────────────────────────────────────────────────────────────────
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  username: string;
  avatar?: string;
  role: 'USER' | 'PROFESSIONAL' | 'ADMIN' | 'SUPERADMIN';
  status: 'Active' | 'Inactive' | 'Suspended';
  isPeerCounselor: boolean;
  counselorId?: string;
  specialization?: string;
  bio?: string;
  createdAt: string;
}

export interface LoginResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

// ─── API Functions ────────────────────────────────────────────────────────
export const authAPI = {
  register: async (data: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ message: string; nextStep: string }> => {
    const res = await apiClient.post('/auth/register', data);
    return res.data;
  },

  verifyOTP: async (data: {
    email: string;
    otp: string;
  }): Promise<{
    message: string;
    data: { id: string; name: string; email: string; username: string };
  }> => {
    const res = await apiClient.post('/auth/verify-otp', data);
    return res.data;
  },

  resendOTP: async (email: string): Promise<{ message: string }> => {
    const res = await apiClient.post('/auth/resend-otp', { email });
    return res.data;
  },

  login: async (data: {
    email: string;
    password: string;
  }): Promise<{ message: string; data: LoginResult }> => {
    const res = await apiClient.post('/auth/login', data);
    return res.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },

  getCurrentUser: async (): Promise<{ message: string; data: AuthUser }> => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },

  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const res = await apiClient.post('/auth/forgot-password', { email });
    return res.data;
  },

  /**
   * Step 1 of password reset — returns tempToken
   */
  verifyResetOTP: async (
    email: string,
    otp: string,
  ): Promise<{ message: string; tempToken: string }> => {
    const res = await apiClient.post('/auth/verify-reset-otp', { email, otp });
    return res.data;
  },

  /**
   * Step 2 of password reset — uses tempToken from verifyResetOTP
   */
  resetPassword: async (
    tempToken: string,
    newPassword: string,
    confirmPassword: string,
  ): Promise<{ message: string }> => {
    const res = await apiClient.post('/auth/reset-password', {
      tempToken,
      newPassword,
      confirmPassword,
    });
    return res.data;
  },

  registerProfessional: async (data: {
    name: string;
    email: string;
    password: string;
    specialization?: string;
    qualifications?: string[];
    bio?: string;
    yearsOfExperience?: number;
    isPeerCounselor?: boolean;
  }): Promise<{
    message: string;
    data: { id: string; name: string; email: string; role: string };
  }> => {
    const res = await apiClient.post('/auth/register-professional', data);
    return res.data;
  },
};
