import { SITE_URL } from '@/lib/seo';
import { ShareDropButton } from '@/components/blog/ShareDropButton';
import { CommentsSection } from '@/components/blog/CommentsSection';
import { UnauthenticatedLayout } from '@/components/layout/UnauthenticatedLayout';
import { blogAPI } from '@/lib/api/blog';
import { ArrowLeft, Calendar, Clock, Heart, Linkedin, Twitter, User } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import sanitizeHtml from 'sanitize-html';

// ─── Server-side data fetching ────────────────────────────────────────────────
const getPost = cache(async (slug: string) => {
  try {
    // Backend: GET /blog/posts/slug/:slug — increments views + returns full post
    return await blogAPI.getPostBySlug(slug);
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPost((await params).slug);
  if (!post) return { title: 'Not Found' };
  return {
    title: `${post.title} | Sọ̀rọ̀ Drops`,
    description: post.excerpt ?? post.content.replace(/<[^>]*>/g, '').substring(0, 160),
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      url: `/drops/${post.slug}`,
      images: post.featuredImage ? [{ url: post.featuredImage }] : [],
    },
  };
}

export default async function DropDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  const publishedDate = new Date(post.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <UnauthenticatedLayout>
      <article className="min-h-screen bg-background transition-colors duration-300 pt-32 pb-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {/* Back */}
          <Link
            href="/drops"
            className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-primary-300 transition-colors mb-8 sm:mb-12 group"
          >
            <ArrowLeft className="w-4 h-4 mr-2 transition-transform group-hover:-translate-x-1" />
            Back to all drops
          </Link>

          {/* Header */}
          <header className="mb-10 sm:mb-12 text-center sm:text-left">
            <div className="inline-block px-4 py-1.5 rounded-full bg-primary/10 dark:bg-white/5 text-primary dark:text-primary-300 text-sm font-bold mb-6 border border-primary/20 dark:border-white/10">
              {post.categories[0]?.name ?? 'General'}
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold font-serif italic mb-8 text-foreground leading-tight">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 sm:gap-6 text-sm font-medium text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>{post.authorRel.name}</span>
              </div>
              <div className="hidden sm:block w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <time dateTime={post.createdAt}>{publishedDate}</time>
              </div>
              <div className="hidden sm:block w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{post.readTime} min read</span>
              </div>
            </div>
          </header>

          {/* Featured Image */}
          {post.featuredImage && (
            <div className="relative w-full aspect-video rounded-3xl overflow-hidden mb-12 shadow-2xl bg-primary-50 dark:bg-background border border-black/5 dark:border-white/10">
              <Image
                unoptimized
                src={post.featuredImage}
                alt={post.title}
                fill
                sizes="(max-width: 1023px) 100vw, 900px"
                className="object-cover"
                priority
              />
            </div>
          )}

          {/* Content */}
          <div
            className="article-content max-w-none text-gray-800 dark:text-gray-200"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content) }}
          />

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-10">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-primary/10 dark:bg-primary/20 text-primary text-xs font-semibold"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Share */}
          <div className="flex items-center justify-between mt-16 pt-8 border-t border-black/10 dark:border-white/10">
            <span className="text-base font-semibold text-foreground">Share this drop</span>
            <div className="flex gap-3">
              {[
                {
                  icon: Twitter,
                  label: 'Twitter',
                  href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(`${SITE_URL}/drops/${post.slug}`)}&text=${encodeURIComponent(post.title)}`,
                },
                {
                  icon: Linkedin,
                  label: 'LinkedIn',
                  href: `https://linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${SITE_URL}/drops/${post.slug}`)}`,
                },
              ].map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:bg-primary/5 hover:text-primary hover:border-primary transition-all"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
              <ShareDropButton slug={post.slug} />
            </div>
          </div>

          {/* Comments — client component */}
          <CommentsSection postId={post.id} initialComments={post.comments ?? []} />

          {/* CTA */}
          <div className="mt-16 p-8 sm:p-12 rounded-[2.5rem] bg-gradient-to-br from-[#1a1a40] to-primary dark:from-[#152042] dark:to-[#0a1536] relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay" />
            <div className="relative z-10 text-center space-y-6">
              <Heart className="w-12 h-12 text-primary-200 mx-auto opacity-80" />
              <h3 className="text-2xl sm:text-3xl font-bold font-serif italic text-white">
                Need someone to talk to right now?
              </h3>
              <p className="text-primary-100 max-w-lg mx-auto">
                Don&apos;t carry the burden alone. Connect with a trained peer counselor.
              </p>
              <Link
                href="/register"
                className="inline-flex items-center justify-center px-8 py-4 rounded-full bg-white text-primary hover:bg-gray-50 font-bold text-lg shadow-xl transition-transform hover:scale-105"
              >
                Access SafeSpace
              </Link>
            </div>
          </div>
        </div>
      </article>
    </UnauthenticatedLayout>
  );
}
