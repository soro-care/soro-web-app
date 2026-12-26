import type { SurveyPayload } from './api/survey';
export interface SurveyAnswers {
  goal: string[];
  mood: number;
  stressLevel: number;
  sleepQuality: number;
  copingStyles: string[];
  substances: string[];
  previousHelp: string;
  medications: string[];
  symptoms: string[];
  selfDescribe: string[];
  age: number;
  sessionType: string;
}
export function surveyPayload(data: SurveyAnswers): SurveyPayload {
  const labels: Record<string, string> = {
    stress: 'Stress management',
    anxiety: 'Anxiety',
    depression: 'Depression',
    trauma: 'Trauma / PTSD',
    sleep: 'Sleep issues',
    growth: 'Personal growth',
    relationships: 'Relationship issues',
    explore: 'General exploration',
  };
  return {
    ageRange:
      data.age < 18 ? 'Under 18' : data.age <= 21 ? '18–21' : data.age <= 25 ? '22–25' : '26+',
    gender: 'Prefer not to say',
    concerns: data.goal.length
      ? data.goal.slice(0, 2).map((goal) => labels[goal] ?? goal)
      : ['General exploration'],
    // Medication or substance use does not establish a diagnosis.
    diagnosed: 'Unsure',
    answers: data,
  };
}
