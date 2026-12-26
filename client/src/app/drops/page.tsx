'use client';

import { UnauthenticatedLayout } from '@/components/layout/UnauthenticatedLayout';
import { blogAPI } from '@/lib/api/blog';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Calendar, Clock, Droplet, Loader2, Search } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// ─── Animation variants (unchanged) ───────────────────────────────────────────
const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};
const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function DropsPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const categoriesQuery = useQuery({
    queryKey: ['blog-categories'],
    queryFn: blogAPI.getCategories,
  });
  const categories = categoriesQuery.data?.categories ?? [];
  const category = categories.find((c) => c.name === activeCategory)?.id;
  const postsQuery = useQuery({
    queryKey: ['blog-posts', category, debouncedSearch],
    queryFn: () =>
      blogAPI.getPosts({
        published: true,
        search: debouncedSearch || undefined,
        category,
        limit: 12,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      }),
  });
  const posts = postsQuery.data?.posts ?? [];
  const isLoading = postsQuery.isPending;

  const allCategories = ['All', ...categories.map((c) => c.name)];

  return (
    <UnauthenticatedLayout>
      <div className="min-h-screen bg-background transition-colors duration-300">
        {postsQuery.isError && (
          <div
            role="alert"
            className="relative z-20 mx-auto mt-24 max-w-3xl rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm"
          >
            We couldn’t load stories.{' '}
            <button className="font-semibold underline" onClick={() => postsQuery.refetch()}>
              Try again
            </button>
          </div>
        )}
        {/* 1. HERO — unchanged */}
        <section className="relative pt-32 pb-16 px-4 sm:px-6 overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/10 dark:bg-primary/20 blur-[100px] rounded-full pointer-events-none -z-10" />
          <div className="max-w-6xl mx-auto text-center relative z-10">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="space-y-6"
            >
              <motion.div
                variants={fadeUp}
                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 dark:bg-white/5 text-primary dark:text-primary-300 mb-2 border border-primary/20 dark:border-white/10"
              >
                <Droplet className="w-8 h-8" />
              </motion.div>
              <motion.h1
                variants={fadeUp}
                className="text-4xl sm:text-5xl md:text-6xl font-semibold font-serif italic text-foreground"
              >
                Sọ̀rọ̀ Drops
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto"
              >
                Stories, insights, and expert advice to help you navigate the beautiful, chaotic
                journey of medical school and beyond.
              </motion.p>
            </motion.div>
          </div>
        </section>

        {/* 2. SEARCH & FILTER — unchanged UI, real state */}
        <section className="px-4 sm:px-6 mb-12 relative z-20">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="w-full md:w-auto overflow-x-auto pb-2 md:pb-0 scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
              <div className="flex gap-2 min-w-max">
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 border ${
                      activeCategory === cat
                        ? 'bg-primary text-primary-foreground border-primary shadow-md'
                        : 'bg-white dark:bg-white/5 text-gray-600 dark:text-gray-300 border-black/5 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="w-full md:w-72 relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400 group-focus-within:text-primary transition-colors" />
              </div>
              <input
                type="text"
                placeholder="Search drops..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-white dark:bg-background border border-gray-200 dark:border-white/10 rounded-full text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm"
              />
            </div>
          </div>
        </section>

        {/* 3. BLOG GRID */}
        <section className="px-4 sm:px-6 pb-24">
          <div className="max-w-6xl mx-auto">
            {isLoading ? (
              <div className="flex justify-center py-24">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <AnimatePresence mode="popLayout">
                  {posts.map((post) => (
                    <motion.article
                      key={post.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.3 }}
                      className="group bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-3xl overflow-hidden flex flex-col hover:shadow-2xl dark:hover:bg-white/10 transition-all duration-500"
                    >
                      {/* Image */}
                      <div className="relative w-full aspect-[4/3] overflow-hidden bg-primary-50 dark:bg-background">
                        {post.featuredImage ? (
                          <Image
                            unoptimized
                            src={post.featuredImage}
                            alt={post.title}
                            fill
                            className="object-cover object-top transition-transform duration-700 group-hover:scale-110"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          />
                        ) : (
                          // Gradient placeholder when no image
                          <div className="w-full h-full bg-gradient-to-br from-primary/20 via-blue-100 to-indigo-200 dark:from-primary/30 dark:via-blue-900/40 dark:to-indigo-900/50" />
                        )}
                        <div className="absolute top-4 left-4 z-10">
                          <span className="px-3 py-1 bg-white/90 dark:bg-black/80 backdrop-blur-md text-primary dark:text-white text-xs font-bold rounded-full shadow-sm">
                            {post.categories[0]?.name ?? 'General'}
                          </span>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      </div>

                      {/* Content */}
                      <div className="p-6 sm:p-8 flex-1 flex flex-col">
                        <div className="flex items-center gap-4 text-xs font-medium text-gray-500 dark:text-gray-400 mb-4">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{formatDate(post.createdAt)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{post.readTime} min read</span>
                          </div>
                        </div>
                        <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-3 line-clamp-2 leading-snug group-hover:text-primary dark:group-hover:text-primary-300 transition-colors">
                          {post.title}
                        </h3>
                        <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-6 line-clamp-3">
                          {post.excerpt ??
                            post.content.replace(/<[^>]*>/g, '').substring(0, 150) + '…'}
                        </p>
                        <div className="mt-auto pt-4 border-t border-black/5 dark:border-white/10">
                          <Link
                            href={`/drops/${post.slug}`}
                            className="inline-flex items-center font-semibold text-primary dark:text-primary-300 hover:text-primary-600 transition-colors"
                          >
                            Read Article{' '}
                            <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                          </Link>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {!isLoading && posts.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-20"
              >
                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center mx-auto mb-4 text-gray-400">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">No drops found</h3>
                <p className="text-gray-500">
                  We couldn&apos;t find any articles matching your search.
                </p>
              </motion.div>
            )}
          </div>
        </section>

        {/* 4. NEWSLETTER CTA — unchanged */}
        <section className="px-4 sm:px-6 pb-20">
          <div className="max-w-4xl mx-auto bg-gradient-to-br from-[#1a1a40] to-primary dark:from-[#152042] dark:to-[#0a1536] rounded-[3rem] p-10 sm:p-16 text-center relative overflow-hidden shadow-2xl border border-transparent dark:border-white/10">
            <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay" />
            <div className="relative z-10 space-y-6 max-w-2xl mx-auto">
              <Droplet className="w-12 h-12 text-primary-200 mx-auto opacity-80" />
              <h2 className="text-3xl sm:text-4xl font-bold font-serif italic text-white">
                Never miss a drop.
              </h2>
              <p className="text-lg text-primary-100">
                Get the latest mental wellness insights delivered straight to your inbox.
              </p>
              <form className="mt-8 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                <input
                  type="email"
                  placeholder="Enter your email address"
                  className="flex-1 px-6 py-4 rounded-full bg-white/10 border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all backdrop-blur-md"
                  required
                />
                <button
                  type="submit"
                  className="px-8 py-4 bg-white text-primary hover:bg-gray-50 rounded-full font-bold transition-all transform hover:scale-105 shadow-lg whitespace-nowrap"
                >
                  Subscribe
                </button>
              </form>
              <p className="text-xs text-white/50 mt-4">We respect your privacy. No spam, ever.</p>
            </div>
          </div>
        </section>
      </div>
    </UnauthenticatedLayout>
  );
}
