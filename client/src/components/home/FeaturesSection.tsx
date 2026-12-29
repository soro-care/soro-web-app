'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';

const features = [
  {
    id: 1,
    title: 'Therapy on Your Terms',
    description:
      'Book sessions when it works for you. Our professionals are ready to support you on your schedule.',
    mockImg: '/app-previews/booking.webp',
    imageHeight: 1323,
  },
  {
    id: 2,
    title: 'Self-Help Tools',
    description:
      'Access reflective journals, mood trackers, and guided prompts designed to help you navigate your emotions.',
    mockImg: '/app-previews/tools.webp',
    imageHeight: 1286,
  },
  {
    id: 3,
    title: 'A Space to Pause',
    description:
      'Find a little room to breathe, explore support, and take the next step at your own pace.',
    mockImg: '/app-previews/pause.webp',
    imageHeight: 1240,
  },
  {
    id: 4,
    title: 'Trusted Care',
    description:
      'Connect with trained peer supporters who understand the pressures of medical school.',
    mockImg: '/app-previews/care.webp',
    imageHeight: 1240,
  },
];

export function FeaturesSection() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const handleAccordionClick = (index: number) => setActiveIndex(index);

  return (
    <section className="py-16 px-4 sm:px-6 bg-background transition-colors duration-300">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center mb-6">
            <h2 className="text-[22px] sm:text-3xl font-semibold font-serif italic text-foreground text-center flex items-center flex-wrap justify-center">
              Made with you in our
              <span className="inline-flex items-center whitespace-nowrap ml-2">
                hearts
                <Image
                  src="/blue-heart.png"
                  alt="heart"
                  className="w-8 h-8 animate-pulse ml-1"
                  width={25}
                  height={25}
                />
              </span>
            </h2>
          </div>
          <p className="text-lg max-w-3xl mx-auto text-gray-600 dark:text-gray-300">
            Sọ̀rọ̀ offers a sanctuary designed for young adults. Here&apos;s what you can explore:
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Accordion List */}
          <div className="space-y-4">
            {features.map((item, index) => {
              const isActive = activeIndex === index;

              return (
                <div
                  key={item.id}
                  className={`relative rounded-2xl border transition-colors duration-200 ${isActive ? 'border-primary/35 bg-primary/5 shadow-md ring-1 ring-primary/20 dark:bg-primary/10' : 'border-foreground/10 bg-background hover:bg-primary/[0.03]'}`}
                >
                  <div className="p-4 sm:p-6">
                    <button
                      type="button"
                      aria-expanded={isActive}
                      aria-controls={`feature-${item.id}`}
                      onClick={() => handleAccordionClick(index)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
                    >
                      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                        {/* Number Indicator */}
                        <div
                          className={`
                          flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-primary font-bold text-lg text-primary transition-colors duration-200
                          ${isActive ? 'bg-primary/10' : 'bg-background'}
                        `}
                        >
                          {item.id}
                        </div>
                        <h3 className="min-w-0 text-left text-base font-medium leading-snug text-foreground sm:text-xl">
                          {item.title}
                        </h3>
                      </div>

                      {/* Chevron */}
                      <div
                        aria-hidden="true"
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-primary transition-transform duration-200 ${isActive ? 'rotate-180 bg-primary/10' : ''}`}
                      >
                        <FiChevronDown className="size-5" />
                      </div>
                    </button>

                    <div id={`feature-${item.id}`} hidden={!isActive} className="mt-4">
                      <p className="mb-2 text-sm leading-6 text-foreground/70 sm:text-base">
                        {item.description}
                      </p>

                      <div className="mt-5 flex justify-center lg:hidden">
                        <AppPreview
                          src={item.mockImg}
                          title={item.title}
                          height={item.imageHeight}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Image Display - Smooth Crossfade */}
          <div className="relative hidden items-center justify-center lg:flex">
            <div className="relative flex h-[38rem] w-full items-center justify-center overflow-hidden rounded-3xl border border-primary/10 bg-linear-to-br from-primary-50 to-white shadow-xl dark:from-primary-900/20 dark:to-transparent dark:border-white/10">
              {/* Decorative background glow */}
              <div className="absolute inset-0 bg-primary/5 dark:bg-primary/20 blur-3xl rounded-full scale-150 transform -translate-y-1/4"></div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndex}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.95 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="relative z-10 flex h-full w-full items-center justify-center p-8"
                >
                  <AppPreview
                    src={features[activeIndex].mockImg}
                    title={features[activeIndex].title}
                    height={features[activeIndex].imageHeight}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AppPreview({ src, title, height }: { src: string; title: string; height: number }) {
  return (
    <div className="relative w-[min(65vw,260px)] rounded-[2.6rem] border-[3px] border-[#344b63] bg-[#101c2a] px-1.5 pb-2 pt-4 shadow-[0_22px_55px_#163b6540] sm:rounded-[3rem]">
      <div className="overflow-hidden rounded-[2rem] bg-[#e9f0f8]">
        <Image
          src={src}
          alt={`${title} in the Soro app`}
          width={720}
          height={height}
          className="block h-auto w-full"
          sizes="260px"
        />
      </div>
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1.5 h-1.5 w-10 -translate-x-1/2 rounded-full bg-[#344b63]"
      />
    </div>
  );
}
