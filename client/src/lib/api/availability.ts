import { apiClient } from './client';

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

export interface DayAvailability {
  id: string;
  day: string;
  slots: TimeSlot[];
  available: boolean;
}

export const availabilityAPI = {
  // GET /availability — my schedule
  getMyAvailability: async (): Promise<{ message: string; data: DayAvailability[] }> => {
    const res = await apiClient.get('/availability');
    return res.data;
  },

  // GET /availability/check-initialized
  checkInitialized: async (): Promise<{ isInitialized: boolean; count: number }> => {
    const res = await apiClient.get('/availability/check-initialized');
    return res.data;
  },

  // POST /availability/initialize
  initialize: async (): Promise<void> => {
    await apiClient.post('/availability/initialize');
  },

  // PUT /availability/:dayId
  updateDay: async (
    dayId: string,
    data: { slots: TimeSlot[]; available: boolean },
  ): Promise<void> => {
    await apiClient.put(`/availability/${dayId}`, data);
  },

  // PUT /availability/bulk/update — save all days in one call
  bulkUpdate: async (
    availabilities: Array<{ day: string; slots: TimeSlot[]; available: boolean }>,
  ): Promise<void> => {
    await apiClient.put('/availability/bulk/update', { availabilities });
  },
};
