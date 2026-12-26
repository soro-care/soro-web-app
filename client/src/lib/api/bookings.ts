import { apiClient } from './client';

export type BookingStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Rescheduled';
export type BookingModality = 'Video' | 'Audio';

export interface BookingUser {
  name: string;
  avatar?: string;
  userId?: string;
}

export interface BookingProfessional {
  name: string;
  avatar?: string;
  isPeerCounselor: boolean;
  counselorId?: string;
  specialization?: string;
}

export interface Booking {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  modality: BookingModality;
  concern: string;
  notes?: string;
  status: BookingStatus;
  meetingLink?: string;
  meetingPassword?: string;
  cancellationReason?: string;
  createdAt: string;
  user?: BookingUser;
  professional?: BookingProfessional;
}

export interface CreateBookingData {
  professionalId: string;
  date: string; // ISO date string
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  modality: BookingModality;
  concern: string;
  notes?: string;
}

export const bookingsAPI = {
  // GET /bookings — returns { message, data, pagination }
  getMyBookings: async (params?: {
    status?: BookingStatus;
    page?: number;
    limit?: number;
  }): Promise<{
    data: Booking[];
    pagination: { total: number; totalPages: number; page: number };
  }> => {
    const res = await apiClient.get('/bookings', { params });
    return res.data;
  },

  // GET /bookings/:id
  getBooking: async (id: string): Promise<{ data: Booking }> => {
    const res = await apiClient.get(`/bookings/${id}`);
    return res.data;
  },

  // POST /bookings
  createBooking: async (
    data: CreateBookingData,
  ): Promise<{ message: string; data: Partial<Booking> }> => {
    const res = await apiClient.post('/bookings', data);
    return res.data;
  },

  // PUT /bookings/:id/cancel
  cancelBooking: async (id: string, cancellationReason: string): Promise<void> => {
    await apiClient.put(`/bookings/${id}/cancel`, { cancellationReason });
  },

  confirmReschedule: async (id: string, accept: boolean): Promise<void> => {
    await apiClient.put(`/bookings/${id}/confirm-reschedule`, { accept });
  },

  // PUT /bookings/:id/confirm  (professional)
  confirmBooking: async (id: string): Promise<void> => {
    await apiClient.put(`/bookings/${id}/confirm`);
  },

  // PUT /bookings/:id/complete  (professional)
  completeBooking: async (id: string): Promise<void> => {
    await apiClient.put(`/bookings/${id}/complete`);
  },

  // PUT /bookings/:id/reschedule  (professional)
  rescheduleBooking: async (
    id: string,
    data: { newDate: string; newStartTime: string; newEndTime: string; reason?: string },
  ): Promise<void> => {
    await apiClient.put(`/bookings/${id}/reschedule`, data);
  },

  // GET /users/professionals/all
  getProfessionals: async (): Promise<{ message: string; data: unknown[] }> => {
    const res = await apiClient.get('/users/professionals/all');
    return res.data;
  },

  // GET /availability/professional/:id
  getProfessionalAvailability: async (professionalId: string) => {
    const res = await apiClient.get(`/availability/professional/${professionalId}`);
    return res.data;
  },
};
