'use client';

import { useState } from 'react';
import { Play, Video } from 'lucide-react';

export function youtubeVideoId(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    const id =
      url.hostname === 'youtu.be'
        ? url.pathname.slice(1)
        : ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)
          ? url.pathname === '/watch'
            ? url.searchParams.get('v')
            : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function AboutVideo() {
  const id = youtubeVideoId(process.env.NEXT_PUBLIC_SORO_VIDEO_URL || '');
  const [playing, setPlaying] = useState(false);
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
      <div className="mb-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-primary dark:text-blue-200">
          The story behind Soro
        </p>
        <h2 className="mt-4 font-serif text-3xl sm:text-4xl">A little closer to who we are.</h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-foreground/65">
          Our purpose, our people, and the community we’re building together.
        </p>
      </div>
      <div className="relative mx-auto aspect-video max-w-4xl overflow-hidden rounded-[2rem] border border-primary/10 bg-[#edf4fc] dark:bg-[#122d49]">
        {playing && id ? (
          <iframe
            title="The Soro story"
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <span
              aria-hidden="true"
              className="absolute -right-20 -top-32 h-80 w-80 rounded-full border-[40px] border-primary/5"
            />
            {id ? (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label="Play the Soro introduction video"
                className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 sm:h-20 sm:w-20"
              >
                <Play size={28} fill="currentColor" />
              </button>
            ) : (
              <Video size={32} className="text-primary dark:text-blue-200" />
            )}
            <p className="relative mt-5 text-lg font-semibold">
              {id ? 'Meet Soro in a few minutes' : 'Our story, on screen soon.'}
            </p>
            <p className="relative mt-2 max-w-sm text-xs text-foreground/60">
              {id
                ? 'Video plays on YouTube when you press play.'
                : 'An introduction from the people behind the community.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
