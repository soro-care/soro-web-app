'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, CalendarDays, LayoutDashboard, UserRound, Video } from 'lucide-react';
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell';
import { AvailabilitySetupBanner } from '@/components/professional/AvailabilitySetupBanner';
import { ProfessionalSurveyGate } from '@/components/professional/ProfessionalSurveyGate';
import { useAuthStore } from '@/lib/stores/authStore';
import { useSurveyStore } from '@/lib/stores/surveyStore';
import { availabilityAPI } from '@/lib/api/availability';
import { getRoleDashboard } from '@/types/auth';
const navigation = [
  { label: 'Overview', href: '/professional/overview', icon: LayoutDashboard },
  { label: 'Availability', href: '/professional/availability', icon: CalendarDays },
  { label: 'Sessions', href: '/professional/sessions', icon: Video },
  { label: 'Resource studio', href: '/professional/resources', icon: BookOpen },
  { label: 'My profile', href: '/professional/account', icon: UserRound },
];
export default function ProfessionalLayout({ children }: { children: React.ReactNode }) {
  const { user, hydrateUser, isHydrated } = useAuthStore();
  const router = useRouter();
  const { hasSurvey, check, isChecking } = useSurveyStore();
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);
  useEffect(() => {
    if (!isHydrated) return;
    if (!user) router.replace('/professional/login');
    else if (user.role !== 'PROFESSIONAL') router.replace(getRoleDashboard(user.role));
  }, [user, isHydrated, router]);
  useEffect(() => {
    if (user?.role === 'PROFESSIONAL') {
      if (hasSurvey === null) check();
      availabilityAPI
        .checkInitialized()
        .then((v) => setReady(v.isInitialized))
        .catch(() => setReady(false));
    }
  }, [user, hasSurvey, check]);
  if (!isHydrated || user?.role !== 'PROFESSIONAL')
    return (
      <p role="status" className="p-8">
        Opening your workspace…
      </p>
    );
  return (
    <WorkspaceShell navigation={navigation} professional>
      {ready === false && (
        <AvailabilitySetupBanner
          onSetup={async () => {
            await availabilityAPI.initialize();
            setReady(true);
          }}
        />
      )}
      {children}
      {hasSurvey === false && !isChecking && (
        <ProfessionalSurveyGate onComplete={() => useSurveyStore.setState({ hasSurvey: true })} />
      )}
    </WorkspaceShell>
  );
}
