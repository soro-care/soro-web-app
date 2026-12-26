'use client';
import { AvatarArt } from '@/components/experience/AvatarArt';
import { usePreferences } from '@/components/experience/shared';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { clientNavigation } from '@/lib/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { BookOpen, HelpCircle, LogOut, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: { name: string; email: string; avatar?: string; memberSince?: string } | null;
}
export function SideDrawer({ isOpen, onClose, user }: SideDrawerProps) {
  const router = useRouter();
  const prefs = usePreferences();
  const logout = useAuthStore((s) => s.logout);
  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="left" className="flex w-80 flex-col pt-14">
        <div className="flex min-w-0 items-center gap-3">
          <AvatarArt kind={prefs.data?.avatarKey} className="size-12 shrink-0" />
          <div className="min-w-0">
            <SheetTitle className="truncate">{user?.name || 'Your space'}</SheetTitle>
            <SheetDescription className="truncate">{user?.email}</SheetDescription>
          </div>
        </div>
        <nav aria-label="Account navigation" className="mt-6 flex-1 space-y-1">
          {[
            ...clientNavigation,
            { href: '/profile', label: 'My profile', icon: User },
            { href: '/drops', label: 'Soro Drops', icon: BookOpen },
            { href: '/support', label: 'Help & support', icon: HelpCircle },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-primary/5"
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <Button
          variant="outline"
          className="mb-4 justify-start text-red-600 dark:text-red-400"
          onClick={async () => {
            await logout();
            onClose();
            router.replace('/login');
          }}
        >
          <LogOut size={18} />
          Sign out
        </Button>
      </SheetContent>
    </Sheet>
  );
}
