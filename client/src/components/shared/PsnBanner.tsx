'use client';

import Image from 'next/image';
import { ArrowLeft, Sparkles } from 'lucide-react';

export function PsnBanner({ onBack }: { onBack?: () => void }) {
  return (
    <header className="relative isolate flex min-h-60 items-center overflow-hidden bg-[#074780] px-6 pb-12 pt-8 text-white sm:px-10">
      <div
        aria-hidden="true"
        className="absolute -bottom-40 -right-12 -z-10 h-72 w-[110%] rotate-[-10deg] rounded-[50%] bg-[#0353a4]"
      />
      <div
        aria-hidden="true"
        className="absolute -right-10 -top-24 -z-10 h-64 w-64 rounded-full border-[35px] border-white/5"
      />
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="absolute left-5 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20"
        >
          <ArrowLeft size={19} />
        </button>
      )}
      <div className={`relative z-10 max-w-sm ${onBack ? 'pt-8' : ''}`}>
        <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.2em] text-blue-100">
          <Sparkles size={15} /> Learn. Listen. Lift each other.
        </p>
        <h1 className="font-serif text-3xl leading-tight sm:text-4xl">
          Peer Support
          <br />
          Network
        </h1>
        <p className="mt-3 max-w-[220px] text-sm leading-6 text-blue-100">
          Small steps. Real connection.
          <br />A stronger community starts here.
        </p>
      </div>
      <div
        aria-hidden="true"
        className="absolute hidden sm:block -right-9 bottom-14 h-36 w-36 rotate-12 rounded-[2.5rem] bg-[#dcecff] sm:right-8 sm:h-44 sm:w-44"
      >
        <Image src="/community.png" alt="" fill sizes="176px" className="object-contain p-5" />
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#ffd37b]" />
      </div>
    </header>
  );
}
