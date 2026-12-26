'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FileText, Plus, ArrowUpRight, Pencil } from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import type { BlogPostsResponse } from '@/lib/api/blog';
import { Button } from '@/components/ui/button';
export default function ContentPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const query = useQuery({
    queryKey: ['editor-posts', page, search, status],
    queryFn: async () =>
      (
        await apiClient.get<BlogPostsResponse>('/admin/posts', {
          params: {
            page,
            limit: 12,
            search,
            published: status === 'all' ? undefined : status === 'published',
          },
        })
      ).data,
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs uppercase tracking-widest text-foreground/50">
            Words that make a difference
          </p>
          <h1 className="font-semibold">Soro Drops</h1>
          <p className="mt-2 text-sm text-foreground/60">
            Write, refine, and share a little perspective.
          </p>
        </div>
        <Button asChild>
          <Link href="/content/new">
            <Plus size={16} /> New Drop
          </Link>
        </Button>
      </div>
      <div className="workspace-panel flex flex-wrap gap-3 p-4">
        <input
          aria-label="Search Drops"
          placeholder="Search Drops…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-foreground/15 bg-transparent px-4"
        />
        <select
          aria-label="Publication status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-foreground/15 bg-background px-4 py-2"
        >
          <option value="all">All Drops</option>
          <option value="draft">Drafts</option>
          <option value="published">Published</option>
        </select>
      </div>
      {query.isPending && <p role="status">Loading Drops…</p>}
      {query.isError && (
        <p role="alert">
          Could not load Drops.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data?.posts.length === 0 && (
        <div className="workspace-panel p-12 text-center">
          <FileText className="mx-auto mb-4 text-foreground/40" />
          <h2 className="text-xl font-semibold">A fresh page awaits.</h2>
          <p className="mt-2 text-sm text-foreground/60">
            Create your first Drop, or try another search.
          </p>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {query.data?.posts.map((post) => (
          <article key={post.id} className="workspace-panel flex flex-col p-6">
            <div className="flex items-center justify-between gap-3">
              <span
                className={`rounded-full px-3 py-1 text-xs ${post.published ? 'bg-accent/25' : 'bg-foreground/5'}`}
              >
                {post.published ? 'Published' : 'Draft'}
              </span>
              <span className="text-xs text-foreground/50">{post.readTime} min read</span>
            </div>
            <h2 className="mt-5 break-words text-xl font-semibold">{post.title}</h2>
            <p className="mt-3 line-clamp-3 text-sm leading-6 text-foreground/60">{post.excerpt}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
              <Link
                href={`/content/${post.id}`}
                className="flex min-h-10 items-center gap-2 text-sm font-semibold"
              >
                <Pencil size={14} /> Edit Drop
              </Link>
              {post.published && (
                <Link
                  href={`/drops/${post.slug}`}
                  className="flex items-center gap-1 text-xs text-foreground/60"
                >
                  View live <ArrowUpRight size={14} />
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
      {query.data && query.data.posts.length > 0 && query.data.pagination.total > 12 && (
        <div className="flex items-center justify-between gap-3">
          {page > 1 && (
            <Button variant="ghost" onClick={() => setPage(page - 1)}>
              Previous
            </Button>
          )}
          <span className="text-sm text-foreground/60">
            Page {page} · {query.data.pagination.total} Drops
          </span>
          {page < query.data.pagination.pages && (
            <Button variant="ghost" onClick={() => setPage(page + 1)}>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
