import { Button } from '@/components/ui/button';
import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
export function VideoSection() {
  return (
    <section className="section-space">
      <div className="page-container">
        <div className="grid items-center gap-8 rounded-3xl bg-primary-800 p-6 text-white sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:p-14">
          <div className="relative mx-auto aspect-square w-full max-w-64">
            <Image
              src="/community-white.png"
              alt="Peer support community"
              fill
              sizes="256px"
              className="object-contain"
            />
          </div>
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              The peer support network
            </p>
            <h2 className="section-title">
              Make a difference.
              <br />
              Start with a conversation.
            </h2>
            <p className="mt-5 max-w-lg leading-relaxed text-white/75">
              Learn the skills to listen, support, and build a more caring student community.
              Discover the Soro Peer Support Network.
            </p>
            <Button asChild className="mt-7 bg-accent text-primary-900 hover:bg-accent/90">
              <Link href="/psn">
                Explore the network <ArrowUpRight size={17} />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
