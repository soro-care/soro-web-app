'use client';
import Image from 'next/image';

import { blogAPI, type BlogComment } from '@/lib/api/blog';
import { useAuthStore } from '@/lib/stores/authStore';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export function CommentsSection({
  postId,
  initialComments,
}: {
  postId: string;
  initialComments: BlogComment[];
}) {
  const [comments, setComments] = useState<BlogComment[]>(initialComments);
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, isAuthenticated } = useAuthStore();

  const handleSubmit = async () => {
    if (!text.trim() || !isAuthenticated) return;
    setIsSubmitting(true);
    try {
      const { comment } = await blogAPI.addComment(postId, text.trim());
      setComments((prev) => [comment, ...prev]);
      setText('');
      toast.success('Comment posted!');
    } catch {
      toast.error('Failed to post comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-16 pt-8 border-t border-black/10 dark:border-white/10">
      <h3 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-primary" />
        {comments.length} Comment{comments.length !== 1 ? 's' : ''}
      </h3>

      {/* Add comment */}
      {isAuthenticated ? (
        <div className="mb-8 flex gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-primary">
              {user?.name?.charAt(0).toUpperCase() ?? 'U'}
            </span>
          </div>
          <div className="flex-1">
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share your thoughts…"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-sm text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-gray-400"
            />
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !text.trim()}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-sm font-bold rounded-full disabled:opacity-50 hover:bg-primary/90 transition-colors"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {isSubmitting ? 'Posting…' : 'Post Comment'}
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-8 p-4 rounded-2xl bg-primary/5 border border-primary/15 text-sm text-gray-600 dark:text-gray-300">
          <a href="/login" className="text-primary font-semibold hover:underline">
            Sign in
          </a>{' '}
          to leave a comment.
        </div>
      )}

      {/* Comments list */}
      <div className="space-y-6">
        {comments.map((c) => (
          <div key={c.id} className="flex gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              {c.authorRel.avatar ? (
                <Image
                  width={48}
                  height={48}
                  unoptimized
                  src={c.authorRel.avatar}
                  alt={c.authorRel.name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-xs font-bold text-primary">
                  {c.authorRel.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-bold text-foreground">{c.authorRel.name}</span>
                <span className="text-xs text-gray-400">
                  {new Date(c.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                {c.content}
              </p>
            </div>
          </div>
        ))}
        {comments.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8">No comments yet. Be the first!</p>
        )}
      </div>
    </div>
  );
}
