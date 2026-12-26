import { apiClient } from './client';
export interface Preferences {
  cornerName: string;
  avatarKey: string;
  quietAppearance: boolean;
  reducedMotion: boolean;
  memoryEnabled: boolean;
}
export interface Activity {
  key: string;
  title: string;
  description: string;
  kind: string;
  seconds: number;
  minSeconds: number;
  inhale?: number;
  exhale?: number;
  steps: string[];
  source: string;
}
export interface Scenario {
  key: string;
  title: string;
  setting: string;
  prompt: string;
  choices: { label: string; reflection: string; next: string }[];
}
export interface Question {
  id: string;
  stage: string;
  title: string;
  options: string[];
}
export interface Catalog {
  activities: Activity[];
  scenarios: Scenario[];
  questions: Question[];
}
export interface Garden {
  total: number;
  availableWater: number;
  stage: number;
  nextGrowthIn: number;
  recent: { kind: string; createdAt: string }[];
  explanation: string;
}
export interface Journal {
  id: string;
  category: string;
  content: string;
  createdAt: string;
}
export interface Memory {
  id: string;
  content: string;
}
export interface PaintingStroke {
  path: string;
  color: string;
  width: number;
}
export interface Painting {
  id: string;
  title: string;
  strokes: PaintingStroke[];
  createdAt: string;
}
export interface ActivityRecord {
  id: string;
  activityKey: string;
  startedAt: string;
  completedAt: string | null;
  helpful: string | null;
  moodBefore: string | null;
  moodAfter: string | null;
}
export interface Resource {
  id: string;
  name: string;
  phone?: string;
  url?: string;
  sourceUrl: string;
  hours: string;
  verifiedAt: string;
  description: string;
  verification: string;
  professionalReview: string;
}
export interface Support {
  resources: Resource[];
  message: string;
  professionalReview: string;
  monitoring: string;
}
export interface DailyChallenge {
  id: string;
  ordinal: number;
  total: number;
  prompt: string;
  dateKey: string;
  completed: boolean;
  answer: string | null;
  completedAt: string | null;
  participationStreak: number;
  message: string;
}
export interface MoodRecord {
  id: string;
  mood: string;
  intensity: string;
  createdAt: string;
  sleepHours?: number | null;
  energy?: number | null;
  context?: string[];
}
export interface MoodReport {
  days: number;
  total: number;
  recordedDays: number;
  missingDays: number;
  sleepEntries: number;
  energyEntries: number;
  distribution: { mood: string; count: number }[];
  recent: MoodRecord[];
  activityFeedback: { activityKey: string; helpful: string | null; count: number }[];
  interpretation: string;
  ai: { aiEnabled: boolean; dataDestination: string };
}
export const wellbeingAPI = {
  preferences: async () => (await apiClient.get<Preferences>('/wellbeing/preferences')).data,
  updatePreferences: async (data: Partial<Preferences>) =>
    (await apiClient.patch<Preferences>('/wellbeing/preferences', data)).data,
  catalog: async () => (await apiClient.get<Catalog>('/wellbeing/catalog')).data,
  garden: async () => (await apiClient.get<Garden>('/wellbeing/garden')).data,
  report: async () => (await apiClient.get<MoodReport>('/moods/report')).data,
  support: async () => (await apiClient.get<Support>('/health/support')).data,
  dailyChallenge: async () =>
    (await apiClient.get<DailyChallenge>('/wellbeing/daily-challenge')).data,
  saveDailyChallenge: async (questionId: string, answer: string) =>
    (
      await apiClient.post<{ saved: boolean; completed: boolean; message: string }>(
        '/wellbeing/daily-challenge',
        { questionId, answer },
      )
    ).data,
  start: async (activityKey: string, moodBefore?: string) =>
    (await apiClient.post<ActivityRecord>('/wellbeing/activities', { activityKey, moodBefore }))
      .data,
  complete: async (id: string, moodAfter?: string) =>
    (await apiClient.post<ActivityRecord>(`/wellbeing/activities/${id}/complete`, { moodAfter }))
      .data,
  feedback: async (id: string, helpful: string) =>
    apiClient.patch(`/wellbeing/activities/${id}/feedback`, { helpful }),
  activities: async (page = 1) =>
    (
      await apiClient.get<{ entries: ActivityRecord[]; pagination: { total: number } }>(
        '/wellbeing/activities',
        { params: { page } },
      )
    ).data,
  journals: async (page = 1) =>
    (
      await apiClient.get<{ entries: Journal[]; pagination: { total: number } }>(
        '/wellbeing/journals',
        { params: { page } },
      )
    ).data,
  paintings: async (page = 1) =>
    (
      await apiClient.get<{ entries: Painting[]; pagination: { total: number } }>(
        '/wellbeing/creative-works',
        { params: { page } },
      )
    ).data,
  savePainting: async (title: string, strokes: PaintingStroke[]) =>
    (await apiClient.post<Painting>('/wellbeing/creative-works', { title, strokes })).data,
  deletePainting: async (id: string) => apiClient.delete(`/wellbeing/creative-works/${id}`),
  saveJournal: async (category: string, content: string) =>
    (await apiClient.post<Journal>('/wellbeing/journals', { category, content })).data,
  editJournal: async (id: string, category: string, content: string) =>
    apiClient.patch(`/wellbeing/journals/${id}`, { category, content }),
  deleteJournal: async (id: string) => apiClient.delete(`/wellbeing/journals/${id}`),
  memory: async () => (await apiClient.get<{ entries: Memory[] }>('/wellbeing/memory')).data,
  saveMemory: async (content: string) => apiClient.post('/wellbeing/memory', { content }),
  editMemory: async (id: string, content: string) =>
    apiClient.patch(`/wellbeing/memory/${id}`, { content }),
  deleteMemory: async (id: string) => apiClient.delete(`/wellbeing/memory/${id}`),
};
export function apiMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  const e = error as { response?: { data?: { message?: string | string[] } } };
  return typeof e.response?.data?.message === 'string' ? e.response.data.message : fallback;
}
