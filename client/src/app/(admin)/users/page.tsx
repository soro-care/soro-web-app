'use client';
import { adminAPI } from '@/lib/api/admin';
import { useAuthStore } from '@/lib/stores/authStore';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
export default function AdminUsersPage() {
  const actor = useAuthStore((state) => state.user);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ['admin-users', filter, page],
    queryFn: () => adminAPI.getAllUsers({ search: filter || undefined, page, limit: 20 }),
  });
  async function change(id: string, kind: 'status' | 'role', value: string) {
    if (busy || !window.confirm(`Change this user’s ${kind} to ${value}?`)) return;
    setBusy(true);
    try {
      if (kind === 'status') await adminAPI.updateUserStatus(id, value);
      else await adminAPI.updateUserRole(id, value);
      await query.refetch();
      toast.success('User updated');
    } catch {
      toast.error('Unable to update this user. Check your permissions and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">User management</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setFilter(search);
        }}
        className="flex flex-wrap gap-3"
      >
        <input
          aria-label="Search users"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email"
          className="min-w-0 flex-1 rounded-xl border bg-background p-3"
        />
        <Button>Search</Button>
      </form>
      {query.isPending && <p role="status">Loading users…</p>}
      {query.isError && (
        <p role="alert">
          Unable to load users.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data?.users.length === 0 && <p>No matching users.</p>}
      <div className="space-y-3">
        {query.data?.users.map((user) => (
          <article
            key={user.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/15 bg-background p-5"
          >
            <div className="min-w-0">
              <h2 className="font-semibold">{user.name}</h2>
              <p className="break-all text-sm text-foreground/60">{user.email}</p>
              <p className="mt-1 text-xs">
                {user.role} · {user.status}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                disabled={busy || user.id === actor?.id}
                onClick={() =>
                  change(user.id, 'status', user.status === 'Active' ? 'Suspended' : 'Active')
                }
              >
                {user.status === 'Active' ? 'Suspend' : 'Activate'}
              </Button>
              {actor?.role === 'SUPERADMIN' && (
                <select
                  aria-label={`Role for ${user.name}`}
                  disabled={busy || user.id === actor.id}
                  value={user.role}
                  onChange={(event) => change(user.id, 'role', event.target.value)}
                  className="rounded-xl border bg-background p-2"
                >
                  {['USER', 'PROFESSIONAL', 'ADMIN', 'SUPERADMIN'].map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
              )}
            </div>
          </article>
        ))}
      </div>
      {query.data && query.data.users.length > 0 && query.data.total > 20 && (
        <div className="flex items-center gap-3">
          {page > 1 && (
            <Button variant="outline" onClick={() => setPage(page - 1)}>
              Previous
            </Button>
          )}
          <span className="text-sm">Page {page}</span>
          {page * 20 < query.data.total && (
            <Button variant="outline" onClick={() => setPage(page + 1)}>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
