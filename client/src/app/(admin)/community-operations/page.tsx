'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api/client';
import { apiMessage } from '@/lib/api/wellbeing';
import { Loading, QueryError } from '@/components/experience/shared';
import { Button } from '@/components/ui/button';
export default function CommunityOperations() {
  const cache = useQueryClient();
  const [circlePage, setCirclePage] = useState(1),
    [commentPage, setCommentPage] = useState(1);
  const [title, setTitle] = useState(''),
    [description, setDescription] = useState(''),
    [capacity, setCapacity] = useState(12),
    [busy, setBusy] = useState(false),
    [userId, setUserId] = useState(''),
    [reviewed, setReviewed] = useState(false);
  const circles = useQuery({
    queryKey: ['admin-circles', circlePage],
    queryFn: async () =>
      (
        await apiClient.get<{
          items: {
            id: string;
            title: string;
            approved: boolean;
            capacity: number;
            _count: { members: number };
          }[];
          total: number;
        }>('/admin/community/circles', { params: { page: circlePage, limit: 20 } })
      ).data,
  });
  const comments = useQuery({
    queryKey: ['admin-echo-comments', commentPage],
    queryFn: async () =>
      (
        await apiClient.get<{
          items: { id: string; content: string; echoId: string }[];
          total: number;
        }>('/admin/community/comments', { params: { page: commentPage, limit: 20 } })
      ).data,
  });
  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.post('/admin/community/circles', { title, description, capacity });
      setTitle('');
      setDescription('');
      await cache.invalidateQueries({ queryKey: ['admin-circles'] });
      toast.success('Small circle created. You are its responsible moderator.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function approve(id: string, approved: boolean) {
    try {
      await apiClient.patch(`/admin/community/circles/${id}`, { approved });
      await cache.invalidateQueries({ queryKey: ['admin-circles'] });
    } catch (e) {
      toast.error(apiMessage(e));
    }
  }
  async function comment(id: string, approved: boolean) {
    try {
      await apiClient.patch(`/admin/community/comments/${id}`, { approved });
      await cache.invalidateQueries({ queryKey: ['admin-echo-comments'] });
    } catch (e) {
      toast.error(apiMessage(e));
    }
  }
  async function issue(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.post(`/admin/community/certificates/${userId}`, { reviewed: true });
      toast.success('Reviewed programme certificate issued.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <h1>Supported community & learning review</h1>
      <p className="text-sm text-muted-foreground">
        Circles are capped at 20 members. Circle stories require approval in the moderation queue.
        Do not open a circle without a moderation plan; no continuous monitoring is promised.
      </p>
      <form className="workspace-panel space-y-4 p-6" onSubmit={create}>
        <h2 className="text-lg font-bold">Open a small circle</h2>
        <label className="block text-sm">
          Title
          <input
            className="experience-input mt-2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            minLength={3}
            maxLength={80}
            required
          />
        </label>
        <label className="block text-sm">
          Purpose and expectations
          <textarea
            className="experience-input mt-2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            minLength={10}
            maxLength={400}
            required
          />
        </label>
        <label className="block text-sm">
          Member limit
          <input
            className="experience-input mt-2 max-w-40"
            type="number"
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            min={2}
            max={20}
          />
        </label>
        <Button disabled={busy}>Create moderated circle</Button>
      </form>
      <section className="workspace-panel space-y-3 p-6">
        <h2 className="font-bold">Circle availability</h2>
        {circles.isPending && <Loading />}
        {circles.isError && <QueryError retry={circles.refetch} />}
        {circles.data && circles.data.items.length > 0 && circles.data.total > 20 && (
          <div className="flex flex-wrap gap-3">
            {circlePage > 1 && (
              <Button variant="outline" onClick={() => setCirclePage((p) => p - 1)}>
                Previous circles
              </Button>
            )}
            {circlePage * 20 < circles.data.total && (
              <Button variant="outline" onClick={() => setCirclePage((p) => p + 1)}>
                More circles
              </Button>
            )}
          </div>
        )}
        {circles.data?.items.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
          >
            <span>
              {c.title} · {c._count.members}/{c.capacity}
            </span>
            <Button variant="outline" onClick={() => approve(c.id, !c.approved)}>
              {c.approved ? 'Pause new activity' : 'Reopen circle'}
            </Button>
          </div>
        ))}
      </section>
      <section className="workspace-panel space-y-4 p-6">
        <h2 className="font-bold">Comments waiting for review</h2>
        {comments.isPending && <Loading />}
        {comments.isError && <QueryError retry={comments.refetch} />}
        {comments.data && comments.data.items.length > 0 && comments.data.total > 20 && (
          <div className="flex flex-wrap gap-3">
            {commentPage > 1 && (
              <Button variant="outline" onClick={() => setCommentPage((p) => p - 1)}>
                Previous comments
              </Button>
            )}
            {commentPage * 20 < comments.data.total && (
              <Button variant="outline" onClick={() => setCommentPage((p) => p + 1)}>
                More comments
              </Button>
            )}
          </div>
        )}
        {comments.data?.items.map((c) => (
          <article key={c.id} className="rounded-xl border p-4">
            <p className="whitespace-pre-wrap text-sm leading-6">{c.content}</p>
            <div className="mt-3 flex gap-3">
              <Button onClick={() => comment(c.id, true)}>Approve</Button>
              <Button variant="outline" onClick={() => comment(c.id, false)}>
                Remove
              </Button>
            </div>
          </article>
        ))}
      </section>
      <form className="workspace-panel space-y-4 p-6" onSubmit={issue}>
        <h2 className="font-bold">Issue a reviewed training certificate</h2>
        <p className="text-sm text-muted-foreground">
          Enrollment and all module completions are checked by the server. This records programme
          review; it must not be described as clinical licensure or external accreditation.
        </p>
        <label className="block text-sm">
          Learner account ID
          <input
            className="experience-input mt-2"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
          />
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={reviewed}
            onChange={(e) => setReviewed(e.target.checked)}
          />
          I have completed the programme’s required learning and safeguarding review for this
          learner.
        </label>
        <Button disabled={busy || !reviewed}>Issue certificate</Button>
      </form>
    </div>
  );
}
