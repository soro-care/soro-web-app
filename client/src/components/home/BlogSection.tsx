'use client';
import { Button } from '@/components/ui/button';
import { blogAPI } from '@/lib/api/blog';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
export function BlogSection() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['recent-posts', 3],
    queryFn: () => blogAPI.getRecentPosts(3),
  });
  return (
    <section className="section-space">
      <div className="page-container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary dark:text-primary-200">
              Soro Drops
            </p>
            <h2 className="section-title">A little perspective helps.</h2>
          </div>
          <Button asChild variant="outline">
            <Link href="/drops">
              Explore all stories <ArrowUpRight size={16} />
            </Link>
          </Button>
        </div>
        {isPending ? (
          <div aria-label="Loading stories" className="grid gap-6 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-3xl bg-primary/5" />
            ))}
          </div>
        ) : data?.posts?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.posts.map((post) => (
              <Link
                key={post.id}
                href={`/drops/${post.slug}`}
                className="group overflow-hidden rounded-3xl border border-primary/10 bg-background transition-shadow hover:shadow-lg dark:border-white/10"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    unoptimized
                    src={post.featuredImage || '/blog.png'}
                    alt=""
                    fill
                    sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 360px"
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <p className="mb-3 text-xs text-foreground/55">{post.readTime || 5} min read</p>
                  <h3 className="font-serif text-xl leading-snug">{post.title}</h3>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary dark:text-primary-200">
                    Read story <ArrowUpRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-primary/10 bg-primary/5 p-8 text-center">
            <p className="text-foreground/70">
              {isError
                ? 'Stories are taking a little longer to load. You can try again on Soro Drops.'
                : 'New perspectives are on their way. Check back soon for stories from Soro.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
