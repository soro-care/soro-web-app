'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { blogAPI } from '@/lib/api/blog';
import { AvatarArt } from './AvatarArt';
import { usePreferences } from './shared';

export function DropCarousel() {
  const drops = useQuery({ queryKey: ['recent-drops'], queryFn: () => blogAPI.getRecentPosts(3) });
  const preferences = usePreferences();
  const viewport = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const posts = drops.data?.posts.slice(0, 3) ?? [];
  const reducedMotion = preferences.data?.reducedMotion ?? false;

  const goTo = useCallback(
    (index: number, smooth = true) => {
      const node = viewport.current;
      const card = node?.querySelector<HTMLElement>(`[data-drop-index="${index}"]`);
      if (!node || !card) return;
      const target = Math.max(0, Math.min(index, posts.length - 1));
      setActive(target);
      const left =
        card.getBoundingClientRect().left - node.getBoundingClientRect().left + node.scrollLeft;
      node.scrollTo({ left, behavior: reducedMotion || !smooth ? 'instant' : 'smooth' });
    },
    [posts.length, reducedMotion],
  );

  useEffect(() => {
    const node = viewport.current;
    if (!node || posts.length < 2 || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (node.dataset.paused === 'true') return;
      if (node.scrollWidth <= node.clientWidth + 2) return;
      goTo((active + 1) % posts.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [active, goTo, posts.length, reducedMotion]);

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    let frame = 0;
    const sync = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const cards = Array.from(node.querySelectorAll<HTMLElement>('[data-drop-index]'));
        if (!cards.length) return;
        const center = node.scrollLeft + node.clientWidth / 2;
        const nearest = cards.reduce((best, card) =>
          Math.abs(card.offsetLeft - node.offsetLeft + card.clientWidth / 2 - center) <
          Math.abs(best.offsetLeft - node.offsetLeft + best.clientWidth / 2 - center)
            ? card
            : best,
        );
        setActive(Number(nearest.dataset.dropIndex) || 0);
      });
    };
    node.addEventListener('scroll', sync, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      node.removeEventListener('scroll', sync);
    };
  }, [posts.length]);

  return (
    <section aria-label="Latest Soro Drops">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Soro Drops</h2>
          <p className="mt-1 text-sm text-muted-foreground">A little reading for the road.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/drops" className="mr-1 text-sm font-semibold text-primary">
            Explore
          </Link>
          <button
            className="experience-tab hidden size-10 items-center justify-center p-0 md:inline-flex"
            aria-label="Previous drop"
            onClick={() => goTo((active - 1 + posts.length) % posts.length)}
            disabled={posts.length < 2}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="experience-tab hidden size-10 items-center justify-center p-0 md:inline-flex"
            aria-label="Next drop"
            onClick={() => goTo((active + 1) % posts.length)}
            disabled={posts.length < 2}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      {drops.isPending ? (
        <div className="flex gap-4 overflow-hidden" aria-label="Loading Soro Drops">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="experience-card h-72 w-[88%] shrink-0 animate-pulse bg-secondary sm:w-[68%] xl:w-[48%]"
            />
          ))}
        </div>
      ) : drops.isError ? (
        <div className="experience-card text-sm text-muted-foreground">
          Drops could not load.{' '}
          <button className="ml-1 underline" onClick={() => drops.refetch()}>
            Try again
          </button>
        </div>
      ) : posts.length ? (
        <>
          <div
            ref={viewport}
            className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
            onMouseEnter={(event) => {
              if (event.currentTarget.scrollWidth > event.currentTarget.clientWidth)
                event.currentTarget.dataset.paused = 'true';
            }}
            onMouseLeave={(event) => {
              delete event.currentTarget.dataset.paused;
            }}
            onFocusCapture={(event) => {
              event.currentTarget.dataset.paused = 'true';
            }}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                delete event.currentTarget.dataset.paused;
            }}
          >
            {posts.map((post, index) => (
              <Link
                className="experience-card w-[88%] shrink-0 snap-center overflow-hidden p-4 sm:w-[68%] xl:w-[48%]"
                data-drop-index={index}
                key={post.id}
                href={`/drops/${post.slug}`}
                aria-label={`${post.title}: read Soro Drop`}
              >
                <div className="relative mb-4 h-40 overflow-hidden rounded-2xl bg-secondary sm:h-44">
                  {post.featuredImage ? (
                    <Image
                      src={post.featuredImage}
                      alt=""
                      fill
                      sizes="(max-width:640px) 88vw, (max-width:1280px) 45vw, 30vw"
                      className="object-cover"
                    />
                  ) : (
                    <AvatarArt kind="moon" className="mx-auto h-full" />
                  )}
                </div>
                <h3 className="font-bold leading-6">{post.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                  {post.excerpt}
                </p>
                <span className="mt-4 inline-flex items-center text-sm font-semibold text-primary">
                  Read this drop →
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-3 flex justify-center gap-2" aria-label="Choose a drop">
            {posts.map((post, index) => (
              <button
                key={post.id}
                type="button"
                aria-label={`Show drop ${index + 1}: ${post.title}`}
                aria-current={active === index ? 'true' : undefined}
                onClick={() => goTo(index)}
                className={`size-2.5 rounded-full transition-colors ${active === index ? 'bg-primary' : 'bg-border'}`}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="experience-card text-sm text-muted-foreground">
          No Drops are published yet.
        </div>
      )}
    </section>
  );
}
