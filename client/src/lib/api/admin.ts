// ============================================
// 📁 FILE: src/lib/api/admin.ts
// Admin API functions
// ============================================

import type { User } from '@/types/auth';
import type { Booking } from './bookings';
import { apiClient } from './client';

export interface AdminStats {
  trends?: {
    userGrowth: { date: string; count: number }[];
    bookingGrowth: { date: string; count: number }[];
  };
  totalUsers: number;
  totalProfessionals: number;
  totalBookings: number;
  totalRevenue: number | null;
  activeUsers: number;
  newUsersThisMonth: number;
  completedBookings: number;
  pendingBookings: number;
  totalEchoStories: number;
  flaggedContent: number;
}

export interface SystemAnalytics {
  platformHealth: {
    totalApiCalls: null;
    errorRate: null;
    averageResponseTime: null;
    uptimeSeconds: number;
  };
  database: { totalRecords: number; storageBytes: number };
  engagement: {
    activeUsersLast30Days: number;
    bookingsLast30Days: number;
    echoesLast30Days: number;
    averageSessionDuration: null;
  };
}

export interface ModerationItem {
  id: string;
  type: 'echo' | 'comment' | 'booking';
  content: string;
  reportCount: number;
  reports?: { reason: string; createdAt: string }[];
  flaggedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export const adminAPI = {
  // Dashboard stats
  getStats: async (): Promise<AdminStats> => {
    const response = await apiClient.get('/admin/dashboard/stats');
    return response.data;
  },

  // Analytics
  getAnalytics: async (): Promise<SystemAnalytics> => {
    const response = await apiClient.get('/admin/analytics/system');
    return response.data;
  },

  // User management
  getAllUsers: async (params?: {
    page?: number;
    limit?: number;
    role?: string;
    status?: string;
    search?: string;
  }): Promise<{ users: User[]; total: number }> => {
    const response = await apiClient.get('/admin/users', { params });
    return response.data;
  },

  getUserDetails: async (userId: string): Promise<User> => {
    const response = await apiClient.get(`/admin/users/${userId}`);
    return response.data;
  },

  updateUserStatus: async (userId: string, status: string): Promise<void> => {
    await apiClient.put(`/admin/users/${userId}/status`, { status });
  },

  updateUserRole: async (userId: string, role: string): Promise<void> => {
    await apiClient.put(`/admin/users/${userId}/role`, { role });
  },

  deleteUser: async (userId: string): Promise<void> => {
    await apiClient.delete(`/admin/users/${userId}`);
  },

  // Booking management
  getAllBookings: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ bookings: Booking[]; total: number }> => {
    const response = await apiClient.get('/admin/bookings', { params });
    return response.data;
  },

  updateBookingStatus: async (bookingId: string, status: string): Promise<void> => {
    await apiClient.put(`/admin/bookings/${bookingId}/status`, { status });
  },

  // Content moderation
  getModerationQueue: async (
    page = 1,
  ): Promise<{
    items: ModerationItem[];
    total: number;
    hasPrevious: boolean;
    hasNext: boolean;
  }> => {
    const response = await apiClient.get('/admin/moderation/queue', {
      params: { page, limit: 20 },
    });
    const queue = response.data as {
      flaggedEchoes: {
        items: Array<{ id: string; content: string; reportCount: number; createdAt: string }>;
        count: number;
      };
      pendingComments: {
        items: Array<{ id: string; content: string; createdAt: string }>;
        count: number;
      };
    };
    const items = [
      ...queue.flaggedEchoes.items.map((item) => ({
        ...item,
        type: 'echo' as const,
        flaggedAt: item.createdAt,
        status: 'pending' as const,
      })),
      ...queue.pendingComments.items.map((item) => ({
        ...item,
        type: 'comment' as const,
        reportCount: 0,
        flaggedAt: item.createdAt,
        status: 'pending' as const,
      })),
    ];
    return {
      items,
      total: queue.flaggedEchoes.count + queue.pendingComments.count,
      hasPrevious: page > 1,
      hasNext: queue.flaggedEchoes.count > page * 20 || queue.pendingComments.count > page * 20,
    };
  },

  moderateContent: async (
    storyId: string,
    action: 'approve' | 'reject',
    reason?: string,
  ): Promise<void> => {
    await apiClient.put(`/echo/moderation/${storyId}`, {
      moderated: action === 'approve',
      isArchived: action === 'reject',
      moderationNote: reason,
    });
  },
};
