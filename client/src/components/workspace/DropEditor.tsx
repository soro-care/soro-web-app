'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Upload } from 'lucide-react';
import sanitizeHtml from 'sanitize-html';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api/client';
import type { BlogPost, BlogCategory } from '@/lib/api/blog';
import { Button } from '@/components/ui/button';
type Fields = {
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  tags: string;
  categories: string[];
  published: boolean;
};
const empty: Fields = {
  title: '',
  excerpt: '',
  content: '',
  featuredImage: '',
  tags: '',
  categories: [],
  published: false,
};
export function DropEditor({ id }: { id?: string }) {
  const query = useQuery({
    queryKey: ['editor-post', id],
    enabled: !!id,
    queryFn: async () => (await apiClient.get<BlogPost>(`/admin/posts/${id}`)).data,
  });
  if (id && query.isPending) return <p role="status">Opening your Drop…</p>;
  if (id && query.isError)
    return (
      <p role="alert">
        Unable to open this Drop.{' '}
        <button className="underline" onClick={() => query.refetch()}>
          Retry
        </button>
      </p>
    );
  return (
    <EditorForm
      key={id || 'new'}
      id={id}
      initial={
        query.data
          ? {
              title: query.data.title,
              excerpt: query.data.excerpt || '',
              content: query.data.content,
              featuredImage: query.data.featuredImage || '',
              tags: query.data.tags.join(', '),
              categories: query.data.categories.map((c) => c.id),
              published: query.data.published,
            }
          : empty
      }
    />
  );
}
function EditorForm({ id, initial }: { id?: string; initial: Fields }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const router = useRouter();
  const cache = useQueryClient();
  const categories = useQuery({
    queryKey: ['blog-categories'],
    queryFn: async () =>
      (await apiClient.get<{ categories: BlogCategory[] }>('/blog/categories')).data.categories,
  });
  const field =
    'mt-2 w-full rounded-xl border border-foreground/15 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent';
  async function uploadCover(file?: File) {
    if (!file || uploading || busy) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      toast.error('Choose a JPG, PNG or WebP image up to 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append('image', file);
      const response = await apiClient.post<{ url: string }>('/admin/posts/image', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      });
      setForm((current) => ({ ...current, featuredImage: response.data.url }));
      toast.success('Cover uploaded. Save your Drop to keep the change.');
    } catch {
      toast.error('Could not upload the cover. Your current image is unchanged.');
    } finally {
      setUploading(false);
    }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || uploading) return;
    setBusy(true);
    try {
      const data = {
        ...form,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
      if (id) await apiClient.put(`/blog/posts/${id}`, data);
      else await apiClient.post('/blog/posts', data);
      await cache.invalidateQueries({ queryKey: ['editor-posts'] });
      if (id) await cache.invalidateQueries({ queryKey: ['editor-post', id] });
      await cache.invalidateQueries({ queryKey: ['blog-posts'] });
      toast.success(form.published ? 'Drop published' : 'Draft saved');
      router.push('/content');
    } catch {
      toast.error('Unable to save. Check your fields and try again.');
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (
      !id ||
      busy ||
      uploading ||
      !window.confirm('Permanently delete this Drop and its comments?')
    )
      return;
    setBusy(true);
    try {
      await apiClient.delete(`/blog/posts/${id}`);
      await cache.invalidateQueries({ queryKey: ['editor-posts'] });
      if (id) await cache.invalidateQueries({ queryKey: ['editor-post', id] });
      await cache.invalidateQueries({ queryKey: ['blog-posts'] });
      toast.success('Drop deleted');
      router.push('/content');
    } catch {
      toast.error('Unable to delete this Drop');
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <Link href="/content" className="text-sm text-foreground/60">
        ← All Drops
      </Link>
      <h1 className="font-semibold">
        {id ? 'Refine your Drop' : 'A new perspective starts here.'}
      </h1>
      <form onSubmit={save} className="grid items-start gap-6 xl:grid-cols-[1fr_300px]">
        <section className="workspace-panel min-w-0 space-y-6 p-5 md:p-7">
          <label className="block text-sm font-medium">
            Title
            <input
              required
              minLength={5}
              maxLength={200}
              className={field}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Give your story a thoughtful title"
            />
          </label>
          <label className="block text-sm font-medium">
            Short introduction
            <textarea
              rows={3}
              maxLength={500}
              className={field}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              placeholder="A little invitation to keep reading…"
            />
          </label>
          <div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="drop-content" className="text-sm font-medium">
                Story
              </label>
              <button
                type="button"
                className="min-h-10 text-xs underline"
                onClick={() => setPreview(!preview)}
              >
                {preview ? 'Continue editing' : 'Preview formatting'}
              </button>
            </div>
            {preview ? (
              <div
                className="min-h-80 whitespace-pre-wrap break-words rounded-xl border border-foreground/10 p-5 [&_h2]:text-xl [&_p]:mb-4"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(form.content) }}
              />
            ) : (
              <textarea
                id="drop-content"
                required
                minLength={100}
                maxLength={100000}
                rows={16}
                className={field}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Write your Drop here. You can use simple HTML for headings, paragraphs, and lists."
              />
            )}
            <p className="mt-2 text-xs text-foreground/50">
              At least 100 characters. Simple HTML is supported; unsafe content is removed in the
              published view.
            </p>
          </div>
        </section>
        <aside className="workspace-panel space-y-5 p-5">
          <h2 className="font-semibold">Publishing details</h2>
          <div>
            <label
              className={`flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-foreground/25 bg-foreground/[.02] px-4 py-5 text-center text-sm ${uploading ? 'opacity-60' : 'hover:border-primary'}`}
            >
              <Upload size={22} aria-hidden="true" />
              <span>{uploading ? 'Uploading cover…' : 'Upload a cover image'}</span>
              <span className="text-xs text-foreground/55">JPG, PNG or WebP · up to 5 MB</span>
              <input
                aria-label="Upload cover image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy || uploading}
                className="sr-only"
                onChange={(event) => {
                  void uploadCover(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </label>
            {form.featuredImage.startsWith('https://') && (
              <div className="relative mt-3 aspect-video overflow-hidden rounded-xl bg-foreground/5">
                <Image
                  unoptimized
                  src={form.featuredImage}
                  alt="Drop cover preview"
                  fill
                  sizes="300px"
                  className="object-cover"
                />
              </div>
            )}
          </div>
          <label className="block text-sm">
            Cover image URL
            <input
              type="url"
              maxLength={2000}
              className={field}
              value={form.featuredImage}
              onChange={(e) => setForm({ ...form, featuredImage: e.target.value })}
              placeholder="https://…"
            />
          </label>
          <label className="block text-sm">
            Tags
            <input
              maxLength={300}
              className={field}
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="Wellbeing, community"
            />
          </label>
          <fieldset>
            <legend className="mb-2 text-sm">Categories</legend>
            {categories.data?.map((c) => (
              <label key={c.id} className="flex min-h-9 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.categories.includes(c.id)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      categories: e.target.checked
                        ? [...form.categories, c.id]
                        : form.categories.filter((x) => x !== c.id),
                    })
                  }
                />
                {c.name}
              </label>
            ))}
            {categories.data?.length === 0 && (
              <p className="text-xs text-foreground/50">
                No categories yet. Tags can help readers find your story.
              </p>
            )}
          </fieldset>
          <label className="flex items-center gap-3 rounded-xl bg-accent/15 p-4 text-sm">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
            />{' '}
            Publish on Soro
          </label>
          <p className="text-xs leading-5 text-foreground/55">
            Drafts are visible only in the admin workspace. Publishing makes this Drop available to
            everyone.
          </p>
          <Button disabled={busy || uploading} className="w-full" type="submit">
            {busy ? 'Saving…' : form.published ? 'Save & publish' : 'Save draft'}
          </Button>
          {id && (
            <Button
              disabled={busy || uploading}
              variant="destructive"
              type="button"
              className="w-full"
              onClick={remove}
            >
              Delete Drop
            </Button>
          )}
        </aside>
      </form>
    </div>
  );
}
