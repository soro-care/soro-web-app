'use client';

import { Share2 } from 'lucide-react';
import { toast } from 'sonner';

export function ShareDropButton({ slug }: { slug: string }) {
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/drops/${slug}`);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link. You can copy it from the address bar.');
    }
  }
  return (
    <button
      type="button"
      onClick={copyLink}
      aria-label="Copy drop link"
      className="w-10 h-10 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:bg-primary/5 hover:text-primary transition-colors"
    >
      <Share2 className="w-4 h-4" />
    </button>
  );
}
