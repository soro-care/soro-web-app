import { CalendarDays, Home, Leaf, Sparkles, Users2 } from 'lucide-react';
export const clientNavigation = [
  { href: '/home', icon: Home, label: 'Home', avatar: 'sun' },
  { href: '/corner', icon: Leaf, label: 'My corner', avatar: 'sprout' },
  { href: '/sessions', icon: CalendarDays, label: 'Sessions', avatar: 'cloud' },
  { href: '/psn', icon: Users2, label: 'Learn', avatar: 'bloom' },
  { href: '/echoes', icon: Sparkles, label: 'Echoes', avatar: 'wave' },
];
export const isActiveRoute = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Reject external destinations and characters normalized away by URL parsers. */
export function localRedirect(target: string | null): string | null {
  return target &&
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !/[\\\u0000-\u0020]/.test(target)
    ? target
    : null;
}
