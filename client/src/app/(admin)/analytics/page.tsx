'use client';
import { adminAPI } from '@/lib/api/admin';
import { useQuery } from '@tanstack/react-query';
export default function AnalyticsPage() {
  const query = useQuery({ queryKey: ['admin-analytics'], queryFn: adminAPI.getAnalytics });
  const trends = useQuery({ queryKey: ['admin-stats'], queryFn: adminAPI.getStats });
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Platform analytics</h1>
      <p className="text-foreground/60">Live database totals and activity over the last 30 days.</p>
      {query.isPending && <p role="status">Loading analytics…</p>}
      {query.isError && (
        <p role="alert">
          Unable to load analytics.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Active users · 30 days', query.data.engagement.activeUsersLast30Days],
            ['Bookings · 30 days', query.data.engagement.bookingsLast30Days],
            ['Echo stories · 30 days', query.data.engagement.echoesLast30Days],
            ['Core records', query.data.database.totalRecords],
            ['Database size', `${(query.data.database.storageBytes / 1024 / 1024).toFixed(1)} MB`],
            [
              'Server uptime',
              `${Math.floor(query.data.platformHealth.uptimeSeconds / 60)} minutes`,
            ],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-primary/15 bg-background p-6">
              {trends.data?.trends && (
                <section className="workspace-panel p-6">
                  <h2 className="mb-6 text-lg font-semibold">The last seven days</h2>
                  <div className="grid gap-8 md:grid-cols-2">
                    {[
                      { title: 'New accounts', values: trends.data.trends.userGrowth },
                      { title: 'New bookings', values: trends.data.trends.bookingGrowth },
                    ].map((chart) => (
                      <div key={chart.title}>
                        <h3 className="mb-4 text-sm font-medium">{chart.title}</h3>
                        <div className="flex h-44 items-end gap-2">
                          {chart.values.map((point) => (
                            <div
                              key={point.date}
                              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                            >
                              <span className="text-xs">{point.count}</span>
                              <div
                                className="w-full rounded-t-lg bg-accent"
                                style={{
                                  height: `${Math.max(2, (point.count / Math.max(1, ...chart.values.map((v) => v.count))) * 100)}px`,
                                }}
                              />
                              <span className="text-[10px] text-foreground/55">
                                {point.date.slice(5)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              <p className="text-sm text-foreground/60">{label}</p>
              <p className="mt-3 text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}
      {trends.data?.trends && (
        <section className="workspace-panel p-6">
          <h2 className="mb-6 text-lg font-semibold">The last seven days</h2>
          <div className="grid gap-8 md:grid-cols-2">
            {[
              { title: 'New accounts', values: trends.data.trends.userGrowth },
              { title: 'New bookings', values: trends.data.trends.bookingGrowth },
            ].map((chart) => (
              <div key={chart.title}>
                <h3 className="mb-4 text-sm font-medium">{chart.title}</h3>
                <div className="flex h-44 items-end gap-2">
                  {chart.values.map((point) => (
                    <div
                      key={point.date}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                    >
                      <span className="text-xs">{point.count}</span>
                      <div
                        className="w-full rounded-t-lg bg-accent"
                        style={{
                          height: `${Math.max(2, (point.count / Math.max(1, ...chart.values.map((v) => v.count))) * 100)}px`,
                        }}
                      />
                      <span className="text-[10px] text-foreground/55">{point.date.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <p className="text-sm text-foreground/60">
        Revenue, ratings, and request-performance metrics are not tracked yet.
      </p>
    </div>
  );
}
