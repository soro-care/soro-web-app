import { Button } from '@/components/ui/button';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-primary/10 bg-[#f5f8fc] py-12 dark:border-white/10 dark:bg-white/[0.025] sm:py-16">
      <div className="page-container">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div className="rounded-3xl bg-primary-800 p-6 text-white sm:p-8">
            <h2 className="font-serif text-3xl leading-tight">You belong here.</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
              Connect, share, and find support in Soro Echoes. A thoughtful community for the
              moments you need to talk.
            </p>
            <Button asChild className="mt-6 bg-accent text-primary-900 hover:bg-accent/90">
              <Link href="/echoes">
                Explore Echoes <ArrowUpRight size={17} />
              </Link>
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-6 py-2 sm:gap-10">
            <div>
              <h3 className="mb-4 text-sm font-semibold">Explore Soro</h3>
              <ul className="space-y-3 text-sm text-foreground/65">
                {[
                  { label: 'Home', href: '/' },
                  { label: 'About us', href: '/about' },
                  { label: 'Soro Drops', href: '/drops' },
                  { label: 'Contact', href: '/contact' },
                ].map((item) => (
                  <li key={item.href}>
                    <Link
                      className="inline-block py-1 hover:text-primary dark:hover:text-primary-200"
                      href={item.href}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-4 text-sm font-semibold">Make yourself at home</h3>
              <ul className="space-y-3 text-sm text-foreground/65">
                <li>
                  <Link className="inline-block py-1" href="/register">
                    Join the community
                  </Link>
                </li>
                <li>
                  <Link className="inline-block py-1" href="/login">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link className="inline-block py-1" href="/professional/login">
                    For professionals
                  </Link>
                </li>
                <li>
                  <a className="inline-block break-all py-1" href="mailto:hello@sorocare.com">
                    hello@sorocare.com
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-primary/10 pt-6 text-xs text-foreground/60 dark:border-white/10 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Sọ̀rọ̀. All rights reserved.</p>
          <p>Every mind deserves care.</p>
        </div>
      </div>
    </footer>
  );
}
