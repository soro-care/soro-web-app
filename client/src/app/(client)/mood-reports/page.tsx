'use client';
import { CornerReport } from '@/components/experience/CornerReport';
import { ExperienceHeader } from '@/components/experience/shared';
export default function MoodReports(){return <div className="experience-page max-w-5xl"><ExperienceHeader title="Your mood observations" back="/corner"/><CornerReport/></div>;}
