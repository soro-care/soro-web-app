import type { CSSProperties } from 'react';
export const AVATARS = ['sprout', 'cloud', 'sun', 'moon', 'wave', 'bloom'] as const;
export type AvatarKey = (typeof AVATARS)[number];
export function AvatarArt({
  kind = 'sprout',
  className = '',
  style,
}: {
  kind?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const colors: Record<string, string> = {
    sprout: '#b1e1d6',
    cloud: '#b6d9ff',
    sun: '#f6d48b',
    moon: '#c5c9f2',
    wave: '#8fc5ff',
    bloom: '#efbdd5',
  };
  const color = colors[kind] || colors.sprout;
  return (
    <svg viewBox="0 0 120 120" className={className} style={style} aria-hidden="true">
      <rect x="2" y="2" width="116" height="116" rx="34" fill={color} fillOpacity=".25" />
      <path
        d="M26 112Q26 78 60 80Q94 78 94 112"
        fill="#0759a9"
        stroke="#10263f"
        strokeWidth="2.5"
      />
      {kind === 'sprout' && (
        <>
          <path
            d="M60 35Q34 35 35 15Q60 13 60 35M60 35Q86 35 86 15Q63 13 60 35"
            fill="#71bfa9"
            stroke="#10263f"
            strokeWidth="2.5"
          />
          <path d="M60 27V45" stroke="#10263f" strokeWidth="3" />
        </>
      )}
      {kind === 'sun' && (
        <path
          d="M60 10V3M30 20L25 14M90 20L95 14M16 48H8M104 48H112"
          stroke="#f0ba45"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {kind === 'cloud' ? (
        <path
          d="M30 81Q12 81 15 60Q14 44 32 43Q30 20 52 20Q75 13 84 40Q109 37 109 60Q110 81 91 81Z"
          fill={color}
          stroke="#10263f"
          strokeWidth="2.5"
        />
      ) : kind === 'bloom' ? (
        <path
          d="M60 16L72 30L91 25L93 44L109 54L98 69L100 88L79 89L64 103L49 90L29 94L26 73L12 62L24 45L26 28L47 30Z"
          fill={color}
          stroke="#10263f"
          strokeWidth="2.5"
        />
      ) : kind === 'wave' ? (
        <path
          d="M26 77Q13 42 39 27Q75 6 96 35Q78 31 83 48Q114 83 87 89Q54 98 26 77Z"
          fill={color}
          stroke="#10263f"
          strokeWidth="2.5"
        />
      ) : (
        <rect
          x="27"
          y="33"
          width="66"
          height="61"
          rx={kind === 'moon' ? 24 : 31}
          fill={color}
          stroke="#10263f"
          strokeWidth="2.5"
        />
      )}
      <ellipse cx="46" cy="59" rx="8" ry="10" fill="#fff" stroke="#10263f" strokeWidth="2" />
      <ellipse cx="74" cy="59" rx="8" ry="10" fill="#fff" stroke="#10263f" strokeWidth="2" />
      <circle cx="48" cy="60" r="3.5" fill="#10263f" />
      <circle cx="72" cy="60" r="3.5" fill="#10263f" />
      <path
        d="M49 77Q60 87 72 76"
        fill="none"
        stroke="#10263f"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="36" cy="72" r="4" fill="#e69f98" fillOpacity=".6" />
      <circle cx="84" cy="72" r="4" fill="#e69f98" fillOpacity=".6" />
    </svg>
  );
}
