import { surveyAPI, type SurveyPayload } from '@/lib/api/survey';
import { toast } from 'sonner';
import { create } from 'zustand';

interface SurveyStore {
  hasSurvey: boolean | null; // null = not yet checked
  isChecking: boolean;
  isSubmitting: boolean;
  check: () => Promise<void>;
  submit: (payload: SurveyPayload) => Promise<void>;
}

export const useSurveyStore = create<SurveyStore>((set) => ({
  hasSurvey: null,
  isChecking: false,
  isSubmitting: false,

  check: async () => {
    set({ isChecking: true });
    try {
      const { hasSurvey } = await surveyAPI.getStatus();
      set({ hasSurvey });
    } catch {
      // If check fails (e.g. network), assume survey exists to avoid forcing it on error
      set({ hasSurvey: true });
    } finally {
      set({ isChecking: false });
    }
  },

  submit: async (payload: SurveyPayload) => {
    set({ isSubmitting: true });
    try {
      await surveyAPI.submit(payload);
      set({ hasSurvey: true });
      toast.success('Assessment saved! Welcome to SORO.');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        'Failed to save assessment.';
      toast.error(message);
      throw err;
    } finally {
      set({ isSubmitting: false });
    }
  },
}));
