'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Droplets } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api/client';
import { apiMessage, wellbeingAPI } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { Loading, QueryError } from './shared';
export function GardenView() {
  const user = useAuthStore((s) => s.user?.id),
    cache = useQueryClient();
  const q = useQuery({ queryKey: ['garden', user], queryFn: wellbeingAPI.garden });
  const [watering, setWatering] = useState(false),
    [busy, setBusy] = useState(false);
  async function water() {
    setBusy(true);
    try {
      await apiClient.post('/wellbeing/garden/water');
      setWatering(true);
      await cache.invalidateQueries({ queryKey: ['garden', user] });
      toast.success('A little care for your garden. Every mood is welcome.');
      setTimeout(() => setWatering(false), 1800);
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (q.isPending) return <Loading />;
  if (q.isError) return <QueryError retry={q.refetch} />;
  const g = q.data,
    stage = g.stage;
  return (
    <section className="experience-card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Room to grow
          </p>
          <h2 className="mt-2 text-2xl font-bold">Your gentle garden</h2>
        </div>
        <span className="rounded-full bg-secondary px-4 py-2 text-sm">
          {g.total} moments of care
        </span>
      </div>
      <svg
        viewBox="0 0 600 280"
        className="mx-auto my-4 w-full max-w-2xl"
        role="img"
        aria-label={`Garden growth stage ${stage + 1} of seven. Growth celebrates participation.`}
      >
        <rect x="0" y="0" width="600" height="280" rx="24" fill="#203b58" />
        <circle cx="492" cy="58" r="25" fill="#f6d48b" />
        <path d="M0 235Q130 130 300 235Q490 168 600 240V280H0Z" fill="#3177b9" />
        <path d="M0 260Q200 212 350 250Q495 225 600 265V280H0Z" fill="#13528d" />
        <ellipse cx="300" cy="249" rx="90" ry="17" fill="#0f1b2c" fillOpacity=".35" />
        <path
          d={`M300 237Q292 ${200 - stage * 12} 306 ${205 - stage * 16}`}
          stroke="#b1e1d6"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        {Array.from({ length: Math.max(1, stage + 1) }, (_, i) => (
          <path
            key={i}
            d={
              i % 2
                ? `M300 ${226 - i * 17}Q350 ${201 - i * 17} 350 ${216 - i * 17}Q326 ${240 - i * 17} 300 ${226 - i * 17}`
                : `M300 ${226 - i * 17}Q249 ${198 - i * 17} 250 ${216 - i * 17}Q274 ${240 - i * 17} 300 ${226 - i * 17}`
            }
            fill={i % 2 ? '#89d4d0' : '#b1e1d6'}
            stroke="#07396e"
            strokeWidth="2"
          />
        ))}
        {stage >= 3 && (
          <>
            <circle cx="306" cy={195 - stage * 16} r="24" fill="#efbdd5" />
            <circle cx="306" cy={195 - stage * 16} r="9" fill="#f6d48b" />
          </>
        )}
        <path d="M110 246V221M510 249V227" stroke="#b1e1d6" strokeWidth="4" />
        {[110, 510].map((x) => (
          <g key={x}>
            <circle cx={x} cy="220" r="10" fill="#f6d48b" />
            <path
              d={`M${x - 4} 222Q${x} 227 ${x + 4} 222`}
              fill="none"
              stroke="#10263f"
              strokeWidth="2"
            />
          </g>
        ))}
        {watering && (
          <g className="garden-water" fill="#8fc5ff">
            {[270, 290, 315, 335].map((x, i) => (
              <path key={x} d={`M${x} ${90 + i * 9}q-10 18 0 18q10 0 0-18`} />
            ))}
          </g>
        )}
        <path d="M63 70Q45 45 65 40Q80 22 101 42Q120 41 124 67Z" fill="#b6d9ff" fillOpacity=".3" />
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-md text-sm leading-6 text-muted-foreground">
          Check in, reflect, write or try a tool to earn water. A difficult day counts too. Your
          plants never wither.
        </p>
        <button
          className="experience-button"
          disabled={busy || g.availableWater === 0}
          onClick={water}
        >
          <Droplets size={18} />
          {busy ? 'Watering…' : `Water garden · ${g.availableWater} drops`}
        </button>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Growth reflects participation, not a wellbeing score. One drop per activity category each
        day. No purchases or streak penalties.
      </p>
      <Link
        className="mt-4 inline-flex min-h-11 items-center text-sm text-primary underline"
        href="/tools/breathing"
      >
        Earn a drop with a breathing practice
      </Link>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer">Recent moments of care</summary>
        <ul className="mt-3 space-y-2">
          {g.recent.map((e, i) => (
            <li key={i} className="flex justify-between gap-2 border-b py-2">
              <span className="capitalize">{e.kind}</span>
              <span className="text-muted-foreground">
                {new Date(e.createdAt).toLocaleDateString()}
              </span>
            </li>
          ))}
          {!g.recent.length && (
            <li>Your first moment can be small. Start whenever you’re ready.</li>
          )}
        </ul>
      </details>
    </section>
  );
}
