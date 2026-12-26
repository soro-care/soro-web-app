import { apiClient } from './client';

export interface PSNModule {
  id: string;
  title: string;
  description?: string;
  videoUrl?: string;
  content: string;
  order: number;
  weekNumber: number;
  unlockDate: string;
}

export interface PSNProgress {
  id: string;
  moduleId: string;
  completed: boolean;
  videoWatched: boolean;
  preAssessment?: unknown;
  postAssessment?: unknown;
  completedAt?: string;
}

export interface PSNModuleWithProgress extends PSNModule {
  isUnlocked: boolean;
  isCompleted: boolean;
  videoWatched: boolean;
  assessmentsCompleted: boolean;
  progress: PSNProgress | null;
}

export interface PSNApplication {
  id: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
  motivation: string;
  availability: string;
  experience: string;
  applicationDate: string;
}

export interface PSNStats {
  totalModules: number;
  completedModules: number;
  progressPercentage: number;
  currentStreak: number;
}

export interface PSNAvailability {
  applicationsOpen: boolean;
  message: string;
}

export const psnAPI = {
  getStatus: async (): Promise<PSNAvailability> =>
    (await apiClient.get<PSNAvailability>('/psn/status')).data,
  // Apply — maps frontend form fields to backend DTO
  apply: async (data: {
    motivation: string;
    availability: string;
    experience: string;
  }): Promise<{ message: string; application: PSNApplication }> => {
    const res = await apiClient.post('/psn/apply', {
      motivation: data.motivation,
      availability: data.availability || 'Flexible',
      experience: data.experience || 'No prior formal experience',
    });
    return res.data;
  },

  // Get my application status
  getMyApplication: async (): Promise<{
    hasApplication: boolean;
    application: PSNApplication | null;
  }> => {
    const res = await apiClient.get('/psn/application/my');
    return res.data;
  },

  // Get available modules (enrolled fellows only)
  getMyModules: async (): Promise<{ modules: PSNModuleWithProgress[]; stats: PSNStats }> => {
    const res = await apiClient.get('/psn/my-modules');
    return res.data;
  },

  // Get specific module with progress
  getModuleDetails: async (
    moduleId: string,
  ): Promise<{ module: PSNModule; progress: PSNProgress }> => {
    const res = await apiClient.get(`/psn/my-modules/${moduleId}`);
    return res.data;
  },

  // Mark video as watched
  markVideoWatched: async (moduleId: string): Promise<void> => {
    await apiClient.post('/psn/video-watched', { moduleId });
  },

  // Submit assessment
  submitAssessment: async (
    moduleId: string,
    data: {
      mcqAnswers?: Array<{ questionId: string; selectedOption: string }>;
      essayAnswers?: Array<{ questionId: string; answer: string }>;
      isPreAssessment: boolean;
    },
  ): Promise<{ message: string; moduleCompleted: boolean }> => {
    const res = await apiClient.post(`/psn/modules/${moduleId}/assessment`, data);
    return res.data;
  },

  // Get overall progress
  getMyProgress: async (): Promise<{
    totalModules: number;
    completedModules: number;
    progressPercentage: number;
    currentStreak: number;
    eligibleForCertificate: boolean;
  }> => {
    const res = await apiClient.get('/psn/my-progress');
    return res.data;
  },

  // Generate certificate
  generateCertificate: async () => {
    const res = await apiClient.post('/psn/certificate');
    return res.data;
  },
};
