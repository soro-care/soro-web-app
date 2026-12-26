'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

// ─── Types (copy from parent file) ────────────────────────────────────────────
type Phase = 'overview' | 'pre-assessment' | 'video' | 'post-mcq' | 'post-essay' | 'complete';

const PHASE_ORDER: Phase[] = [
  'overview',
  'pre-assessment',
  'video',
  'post-mcq',
  'post-essay',
  'complete',
];

// ─── Snake layout ─────────────────────────────────────────────────────────────
// Row 0 (L→R):  [0: Overview]  [1: Pre-check]  [2: Video]
//                                                      ↓
// Row 1 (R→L):  [5: Complete] [4: Reflection] [3: Assessment]
//
// Grid positions as [col, row]:
const GRID: [number, number][] = [
  [0, 0], // phase 0 → row 0, col 0
  [1, 0], // phase 1 → row 0, col 1
  [2, 0], // phase 2 → row 0, col 2
  [2, 1], // phase 3 → row 1, col 2  ← snake turns here
  [1, 1], // phase 4 → row 1, col 1
  [0, 1], // phase 5 → row 1, col 0
];

const PHASE_META = [
  { label: 'Overview', icon: '📋' },
  { label: 'Pre-check', icon: '✏️' },
  { label: 'Video', icon: '▶️' },
  { label: 'Assessment', icon: '📝' },
  { label: 'Reflection', icon: '💭' },
  { label: 'Complete', icon: '🏆' },
];

// Snake edge order: fill animates along this path
const EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
] as const;

// ─── Layout constants ─────────────────────────────────────────────────────────
const PAD = 20; // outer padding
const COL_W = 84; // column center-to-center distance
const ROW_H = 80; // row center-to-center distance
const NR = 20; // node radius (node is 40×40px)
const SKIP = 26; // offset from node center to line endpoint (> NR for gap)

const SVG_W = PAD * 2 + COL_W * 2 + NR * 2; // 20+20 + 84+84 + 20+20 = 248
const SVG_H = PAD * 2 + ROW_H + NR * 2; // 20+20 + 80    + 20+20 = 160
const CONT_H = SVG_H + 26; // +26 for bottom-row labels

// Primary colour (matches SORO --primary: #0353a4)
const PRIMARY = '#0353a4';

// ─── Helpers ──────────────────────────────────────────────────────────────────
/** Return SVG pixel centre for a phase node. */
function nodeCenter(idx: number): { x: number; y: number } {
  const [col, row] = GRID[idx];
  return {
    x: PAD + col * COL_W + NR,
    y: PAD + row * ROW_H + NR,
  };
}

/** Return start/end coords and length for the edge line between two phases. */
function edgeGeometry(from: number, to: number) {
  const fc = nodeCenter(from);
  const tc = nodeCenter(to);
  const dx = tc.x - fc.x;
  const dy = tc.y - fc.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const nx = dx / d;
  const ny = dy / d;
  // Start just past the "from" node, end just before the "to" node
  const x1 = fc.x + nx * SKIP;
  const y1 = fc.y + ny * SKIP;
  const x2 = tc.x - nx * SKIP;
  const y2 = tc.y - ny * SKIP;
  const len = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  // Midpoint for arrow placement
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  // Angle for arrow rotation
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  return { x1, y1, x2, y2, len, mx, my, angle };
}

// ─── PhaseTabs ────────────────────────────────────────────────────────────────
export function PhaseTabs({ phase }: { phase: Phase }) {
  const currIdx = PHASE_ORDER.indexOf(phase);

  return (
    <div className="bg-white dark:bg-background border-b border-gray-100 dark:border-white/5 ">
      {/* Fixed-size container, centred */}
      <div
        className="relative mx-auto"
        style={{ width: SVG_W, height: CONT_H }}
        role="img"
        aria-label={`Module progress: step ${currIdx + 1} of ${PHASE_ORDER.length} — ${PHASE_META[currIdx].label}`}
      >
        {/* ── SVG snake path ── */}
        <svg
          className="absolute top-0 left-0 overflow-visible"
          width={SVG_W}
          height={SVG_H}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          aria-hidden="true"
        >
          {EDGES.map(([from, to], i) => {
            const { x1, y1, x2, y2, len, mx, my, angle } = edgeGeometry(from, to);
            // An edge fills when the user has moved PAST the "from" phase
            const isFilled = currIdx > from;

            return (
              <g key={i}>
                {/* ── Background track ── */}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  strokeWidth={3}
                  strokeLinecap="round"
                  stroke="currentColor"
                  className="text-gray-200 dark:text-white/10"
                />

                {/* ── Animated fill (snake paint) ── */}
                {/*
                  strokeDasharray = len  → one dash the full length of the segment
                  strokeDashoffset animates from len (invisible) → 0 (fully drawn).
                  Because x1/y1 is always at the "from-node" end, the fill always
                  travels from the current phase outward — snaking left-to-right
                  on row 0, then right-to-left on row 1.
                */}
                <motion.line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={PRIMARY}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={len}
                  initial={{ strokeDashoffset: len }}
                  animate={{ strokeDashoffset: isFilled ? 0 : len }}
                  transition={{
                    duration: 0.6,
                    ease: [0.4, 0, 0.2, 1],
                    // Very slight stagger so adjacent fills cascade naturally
                    delay: isFilled ? i * 0.04 : 0,
                  }}
                />

                {/* ── Directional arrow (mid-segment) ── */}
                <motion.g
                  transform={`translate(${mx},${my}) rotate(${angle})`}
                  initial={false}
                  animate={{ opacity: isFilled ? 0.9 : 0.25 }}
                  transition={{ duration: 0.35 }}
                >
                  {/* Tiny arrowhead polygon — points forward */}
                  <polygon points="-5,-3 4.5,0 -5,3" fill={isFilled ? PRIMARY : '#cbd5e1'} />
                </motion.g>
              </g>
            );
          })}

          {/* ── Row labels (subtle, outside nodes) ── */}
          {/* Row 0 direction hint */}
          <text
            x={SVG_W / 2}
            y={PAD - 6}
            textAnchor="middle"
            className="fill-gray-300 dark:fill-white/15"
            fontSize={8}
            fontWeight={600}
            letterSpacing={1}
          ></text>
        </svg>

        {/* ── Phase nodes ── */}
        {PHASE_ORDER.map((ph, idx) => {
          const { x, y } = nodeCenter(idx);
          const done = currIdx > idx;
          const active = currIdx === idx;

          return (
            <div
              key={ph}
              className="absolute"
              style={{
                left: x - NR,
                top: y - NR,
                width: NR * 2, // 40px
              }}
            >
              {/* ── Circle ── */}
              <motion.div
                animate={{ scale: active ? 1.12 : 1 }}
                transition={{ type: 'spring', damping: 18, stiffness: 340 }}
                className={[
                  'w-10 h-10 rounded-full border-2',
                  'flex items-center justify-center mx-auto',
                  'shadow-sm transition-colors duration-300',
                  done
                    ? 'bg-primary border-primary text-primary-foreground'
                    : active
                      ? [
                          'bg-white dark:bg-background',
                          'border-primary text-primary',
                          'ring-[3px] ring-primary/20 dark:ring-primary/25',
                        ].join(' ')
                      : 'bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-400',
                ].join(' ')}
              >
                {done ? (
                  /* Animated checkmark on completion */
                  <motion.div
                    initial={{ scale: 0, rotate: -120 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', damping: 13, stiffness: 260 }}
                  >
                    <Check className="w-[18px] h-[18px]" strokeWidth={3} />
                  </motion.div>
                ) : (
                  <span className="text-sm leading-none select-none" aria-hidden="true">
                    {PHASE_META[idx].icon}
                  </span>
                )}
              </motion.div>

              {/* ── Label ── */}
              {/*
                Position is absolute relative to the 40px node div.
                left: 50% + translateX(-50%) centres the whitespace-nowrap
                text under the node regardless of label width.
              */}
              <motion.p
                animate={{
                  color: done
                    ? `${PRIMARY}88` // 53% opacity for done
                    : active
                      ? PRIMARY
                      : '#9ca3af',
                }}
                transition={{ duration: 0.3 }}
                className="absolute text-[8.5px] font-bold leading-tight whitespace-nowrap text-center pointer-events-none"
                style={{
                  top: NR * 2 + 5, // 45px — just below the node circle
                  left: '50%',
                  transform: 'translateX(-50%)',
                }}
                aria-hidden="true"
              >
                {PHASE_META[idx].label}
              </motion.p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default PhaseTabs;
