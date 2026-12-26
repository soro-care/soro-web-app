'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  CalendarDays,
  FileText,
  Flag,
  LayoutDashboard,
  LifeBuoy,
  Settings2,
  Users,
  UserCheck,
} from 'lucide-react';
import { WorkspaceShell, type WorkspaceNav } from '@/components/workspace/WorkspaceShell';
import { useAuth } from '@/lib/hooks/useAuth';
import { getRoleDashboard } from '@/types/auth';
const navigation: WorkspaceNav[] = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'People', href: '/users', icon: Users },
  { label: 'Bookings', href: '/all-bookings', icon: CalendarDays },
  { label: 'Soro Drops', href: '/content', icon: FileText },
  { label: 'Support & contact', href: '/support-tickets', icon: LifeBuoy },
  { label: 'Peer applications', href: '/peer-applications', icon: UserCheck, elevated: true },
  { label: 'Community & training', href: '/community-operations', icon: Users, elevated: true },
  { label: 'Moderation', href: '/moderation', icon: Flag, elevated: true },
  { label: 'Analytics', href: '/analytics', icon: BarChart3, elevated: true },
  { label: 'Operations', href: '/operations', icon: Settings2, elevated: true },
];
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth(true);
  const router = useRouter();
  const pathname = usePathname();
  const allowed = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const elevated = navigation.some(
    (item) => item.elevated && (pathname === item.href || pathname.startsWith(item.href + '/')),
  );
  useEffect(() => {
    if (user && !allowed) router.replace(getRoleDashboard(user.role));
  }, [user, allowed, router]);
  if (!allowed) return null;
  return (
    <WorkspaceShell navigation={navigation}>
      {elevated && user?.role !== 'SUPERADMIN' ? (
        <div className="workspace-panel p-8">
          <h1 className="text-2xl font-semibold">Super admin access required</h1>
          <p className="mt-3">
            Your account can manage people, bookings, Soro Drops, and the support inbox.
          </p>
        </div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
