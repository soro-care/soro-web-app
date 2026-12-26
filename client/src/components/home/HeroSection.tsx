import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowUpRight, Heart, Sparkles } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-linear-to-b from-[#edf7f5] via-[#f8f4ee] to-background pt-28 pb-12 dark:from-[#0b202d] dark:via-background sm:pt-36 sm:pb-20">
      <div className="page-container">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="max-w-xl">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/60 px-3.5 py-2 text-xs font-semibold tracking-wide text-primary-700 dark:bg-white/5 dark:text-primary-100">
              <Sparkles size={15} /> A little support. A meaningful difference.
            </p>
            <h1 className="font-serif text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.08] tracking-[-0.025em]">
              Because every{' '}
              <span className="block italic text-primary dark:text-primary-300">mind deserves</span>
              care.
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-foreground/70 sm:text-lg">
              You don’t have to figure it all out alone. Connect with caring people and discover
              tools to support your emotional well-being, one day at a time.
            </p>
            <div className="mt-8 mx-auto grid w-full max-w-sm grid-cols-1 gap-3 sm:mx-0 sm:flex sm:max-w-none sm:items-center">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/register">
                  Start your journey <ArrowUpRight size={18} />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <Link href="/about">
                  Get to know Soro <ArrowRight size={18} />
                </Link>
              </Button>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-foreground/65">
              <Heart size={16} className="text-primary dark:text-primary-300" /> Your pace. Your
              space. Your well-being.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-xl">
            <div className="overflow-hidden rounded-[2rem] border border-primary/10 bg-white/60 p-3 shadow-xl shadow-primary/5 dark:bg-white/5 sm:rounded-[2.5rem] sm:p-4">
              <Image
                src="/hero.png"
                alt="A woman enjoying a peaceful moment outdoors"
                width={600}
                height={600}
                sizes="(max-width: 1023px) 90vw, 520px"
                className="aspect-square w-full rounded-[1.5rem] object-cover sm:rounded-[2rem]"
                priority
              />
            </div>
            <div className="absolute bottom-6 left-6 right-6 flex items-center gap-3 rounded-2xl border border-white/60 bg-white/95 p-4 shadow-lg dark:border-white/10 dark:bg-primary-900/95 sm:bottom-8 sm:left-8 sm:right-8">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#e8f5ed] text-[#387555]">
                <Heart size={21} />
              </span>
              <div>
                <p className="text-sm font-semibold">A space where you belong.</p>
                <p className="mt-1 text-xs leading-relaxed text-foreground/60">
                  Small steps toward feeling more like yourself.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
