'use client';
import { clientNavigation, isActiveRoute } from '@/lib/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AvatarArt } from '@/components/experience/AvatarArt';
export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Bottom navigation"
      className="mobile-bottom-nav fixed inset-x-3 bottom-[calc(.65rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto max-w-lg rounded-full border border-border bg-card/95 p-1.5 shadow-[0_8px_32px_#071c3426] backdrop-blur-md lg:hidden"
    >
      <div className="grid grid-cols-5 gap-0.5">
        {clientNavigation.map(({ href, label, avatar }) => {
          const active = isActiveRoute(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[68px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-[10px] font-semibold sm:text-xs ${active ? 'bg-secondary text-foreground' : 'text-muted-foreground'}`}
            >
              <AvatarArt
                kind={avatar}
                className={`size-9 sm:size-10 ${active ? '' : 'grayscale opacity-65'}`}
              />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
