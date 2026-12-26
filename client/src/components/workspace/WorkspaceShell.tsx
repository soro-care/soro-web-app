'use client';
import { useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, LogOut, Menu, ShieldCheck, type LucideIcon } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/stores/authStore';
export type WorkspaceNav = { href: string; label: string; icon: LucideIcon; elevated?: boolean };
export function WorkspaceShell({
  children,
  navigation,
  professional = false,
}: {
  children: ReactNode;
  navigation: WorkspaceNav[];
  professional?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const superAdmin = user?.role === 'SUPERADMIN';
  const role = professional ? 'Professional' : superAdmin ? 'Super admin' : 'Administrator';
  const items = navigation.filter((item) => !item.elevated || superAdmin);
  const current = items.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + '/'),
  );
  const sidebar = (
    <div className="flex h-full flex-col p-5">
      <Link
        href={professional ? '/professional/overview' : '/dashboard'}
        onClick={() => setOpen(false)}
        className="mb-10 flex items-center gap-3 px-2 pt-3"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent font-serif text-3xl text-[#163b3a]">
          s.
        </span>
        <span>
          <strong className="text-2xl tracking-tight">
            soro<span className="text-[#388681]">.</span>
          </strong>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[.2em] text-foreground/50">
            {role}
          </span>
        </span>
      </Link>
      <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.2em] text-foreground/40">
        Your workspace
      </p>
      <nav aria-label={`${role} navigation`} className="flex-1 space-y-1 overflow-y-auto">
        {items.map(({ href, label, icon: Icon, elevated }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={pathname === href ? 'page' : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${pathname === href || pathname.startsWith(href + '/') ? 'bg-accent text-[#143d3a]' : 'text-foreground/65 hover:bg-accent/15'}`}
          >
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {elevated && <ShieldCheck size={13} className="opacity-50" />}
          </Link>
        ))}
      </nav>
      <div className="my-5 rounded-2xl border border-accent/40 bg-accent/10 p-4">
        <p className="text-sm font-semibold">Care starts with connection.</p>
        <Link href="/support" className="mt-2 flex items-center gap-2 text-xs text-foreground/65">
          Contact the Soro team <ArrowUpRight size={14} />
        </Link>
      </div>
      <div className="border-t border-foreground/10 pt-4">
        <p className="truncate text-sm font-semibold">{user?.name}</p>
        <p className="mt-1 truncate text-xs text-foreground/50">{user?.email}</p>
        <button
          onClick={async () => {
            await logout();
            window.location.assign(professional ? '/professional/login' : '/admin/login');
          }}
          className="mt-3 flex min-h-10 items-center gap-2 text-xs text-foreground/60"
        >
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </div>
  );
  return (
    <div
      className={`${professional ? 'professional-workspace' : 'admin-workspace'} workspace min-h-dvh text-foreground`}
    >
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-foreground/10 bg-background lg:block">
        {sidebar}
      </aside>
      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-3 border-b border-foreground/10 bg-background/95 px-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open navigation"
                >
                  <Menu size={20} />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className={`${professional ? 'professional-workspace' : 'admin-workspace'} w-[min(290px,90vw)] p-0`}
              >
                <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
                <SheetDescription className="sr-only">Pages and account controls</SheetDescription>
                {sidebar}
              </SheetContent>
            </Sheet>
            <span className="truncate text-sm text-foreground/60">
              Workspace <span className="mx-2 opacity-40">/</span>{' '}
              <span className="font-semibold text-foreground">{current?.label || 'Overview'}</span>
            </span>
          </div>
          <span className="shrink-0 rounded-full border border-accent/50 bg-accent/15 px-3 py-1.5 text-xs font-medium">
            {role}
          </span>
        </header>
        <main className="mx-auto max-w-[1600px] p-4 md:p-8 xl:p-10">{children}</main>
      </div>
    </div>
  );
}
