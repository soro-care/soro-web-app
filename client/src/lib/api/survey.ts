import type { SurveyAnswers } from '../survey';
import { apiClient } from './client';

export interface SurveyPayload {
  answers?: SurveyAnswers;
  ageRange: 'Under 18' | '18–21' | '22–25' | '26+';
  gender: 'Female' | 'Male' | 'Prefer not to say';
  concerns: string[]; // 1–2 items
  otherConcern?: string;
  diagnosed: 'Yes' | 'No' | 'Unsure';
  diagnosisDetails?: string;
}

export interface SurveyStatusResponse {
  hasSurvey: boolean;
  survey: SurveyPayload | null;
}

export const surveyAPI = {
  getStatus: async (): Promise<SurveyStatusResponse> => {
    const res = await apiClient.get('/survey/my-survey');
    return res.data;
  },

  submit: async (payload: SurveyPayload) => {
    const res = await apiClient.post('/survey/submit', payload);
    return res.data;
  },

  update: async (payload: Partial<SurveyPayload>) => {
    const res = await apiClient.put('/survey/update', payload);
    return res.data;
  },
};
