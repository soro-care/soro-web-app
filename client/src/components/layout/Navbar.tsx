'use client';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useTheme } from '@/hooks/useTheme';
import { ArrowUpRight, Menu, Moon, Sun } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const links = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Soro Drops', href: '/drops' },
  { label: 'Contact', href: '/contact' },
];
export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-primary/10 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-background/90">
      <div className="page-container flex h-18 items-center justify-between gap-3 lg:h-20">
        <Link href="/" aria-label="Soro home" className="relative h-10 w-28 shrink-0 sm:w-32">
          <Image
            src="/light.png"
            alt="Soro"
            fill
            sizes="128px"
            className="object-contain dark:hidden"
            priority
          />
          <Image
            src="/dark.png"
            alt=""
            fill
            sizes="128px"
            className="hidden object-contain dark:block"
            priority
          />
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {links.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className={`rounded-lg py-2 text-sm font-semibold transition-colors ${pathname === href ? 'text-primary dark:text-primary-200' : 'text-foreground/65 hover:text-foreground'}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
            onClick={toggleTheme}
            disabled={!mounted}
          >
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </Button>
          <Button asChild variant="outline" className="hidden sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild className="hidden lg:inline-flex">
            <Link href="/register">
              Get started <ArrowUpRight size={16} />
            </Link>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden">
                <Menu size={23} />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 pt-16">
              <SheetTitle className="font-serif text-2xl">A little space for you.</SheetTitle>
              <SheetDescription className="mt-2">Explore Soro at your own pace.</SheetDescription>
              <nav aria-label="Mobile navigation" className="my-8 flex flex-col gap-2">
                {links.map(({ label, href }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === href ? 'page' : undefined}
                    className={`rounded-xl px-4 py-3 font-medium ${pathname === href ? 'bg-primary/10 text-primary dark:text-primary-200' : 'hover:bg-primary/5'}`}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
              <div className="flex flex-col gap-3">
                <Button asChild>
                  <Link href="/register" onClick={() => setOpen(false)}>
                    Get started
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/login" onClick={() => setOpen(false)}>
                    Sign in
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
