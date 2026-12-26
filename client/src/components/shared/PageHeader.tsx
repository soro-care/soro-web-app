'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';

interface PageHeaderProps {
  title: string;
  titleDot?: boolean; // pink dot after title (SafeSpace style)
  rightSlot?: React.ReactNode; // anything in top-right corner
  height?: string; // tailwind height class, default h-[180px]
}

export default function PageHeader({
  title,
  titleDot = false,
  rightSlot,
  height = 'h-[130px] sm:h-[160px]',
}: PageHeaderProps) {
  const router = useRouter();

  return (
    <div className={`relative w-full ${height} overflow-hidden shrink-0`}>
      {/* Background SVG */}
      <Image
        src="/header-bg.svg"
        alt=""
        fill
        sizes="100vw"
        className="object-cover object-center"
        priority
      />

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/10 dark:bg-black/40 pointer-events-none" />

      {/* Back button */}
      <button
        onClick={() => router.back()}
        aria-label="Go back"
        className="absolute top-6 left-4 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 active:scale-95 transition-all z-10 shadow-sm"
      >
        {/* inline ArrowLeft to avoid extra import coupling */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
      </button>

      {/* Centred title */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10 px-16">
        <h1 className="text-[22px] font-semibold text-white font-serif  drop-shadow tracking-wide text-center">
          {title}
          {titleDot && <span className="ml-1 text-pink-300">.</span>}
        </h1>
      </div>

      {/* Right slot (e.g. + button or empty) */}
      {rightSlot && <div className="absolute top-6 right-4 z-10">{rightSlot}</div>}
    </div>
  );
}
