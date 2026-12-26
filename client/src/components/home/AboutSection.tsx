'use client';

import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function AboutSection() {
  return (
    <section className="bg-background transition-colors duration-300">
      <div className="max-w-6xl mb-12 px-4 sm:px-6 mx-auto flex flex-col md:flex-row items-center gap-8">
        {/* Image Column - Natural scaling to prevent cropping */}
        <div className="md:w-1/2 w-full order-2 md:order-1">
          <div className="rounded-2xl overflow-hidden relative">
            <Image
              src="/about-us.png"
              alt="About Soro"
              width={800}
              height={600}
              className="block dark:hidden w-full h-auto object-contain"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
            <Image
              src="/about-us-white.png"
              alt="About Soro"
              width={800}
              height={600}
              className="hidden dark:block w-full h-auto object-contain"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
        </div>

        {/* Text Column */}
        <div className="md:w-1/2 order-1 md:order-2">
          <h2 className="text-2xl sm:text-3xl font-semibold font-serif italic mb-4 sm:mb-6 text-foreground">
            Your mental wellness journey starts here
          </h2>
          <p className="text-base sm:text-lg mb-6 sm:mb-8 text-gray-800 dark:text-gray-300 leading-relaxed">
            Sọ̀rọ̀ was born from a simple truth: young people deserve better mental health support.
            We&apos;re here to break the stigma, one conversation at a time. Connect with peers who
            understand your unique pressures in a safe, confidential space.
          </p>
          <Link
            href="/about"
            className="inline-flex items-center font-medium text-primary hover:text-primary-600 transition-colors"
          >
            Learn more about us <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>
      </div>
    </section>
  );
}
