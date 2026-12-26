'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';

const works = [
  {
    id: 1,
    lightImg: '/work1.png',
    darkImg: '/work1-white.png',
    description: "Ready to talk? Sign in and let's get started. We are here and ready to listen.",
  },
  {
    id: 2,
    lightImg: '/work2.png',
    darkImg: '/work2-white.png',
    description: 'Select a professional whose availability suits you and book your session today.',
  },
  {
    id: 3,
    lightImg: '/work3.png',
    darkImg: '/work3-white.png',
    description: 'Start your path to mental wellness with caring support and regular check-ins.',
  },
];

export function HowItWorksSection() {
  return (
    <section className="py-16 px-4 sm:px-6 bg-background transition-colors duration-300">
      <div className="max-w-6xl mx-auto text-center">
        {/* Header Icon - Zero Flash Technique */}
        <div className="inline-block max-w-full mb-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto relative">
            <Image
              src="/meditate.png"
              alt="Soro meditate icon"
              fill
              sizes="80px"
              className="block dark:hidden object-contain"
            />
            <Image
              src="/meditate-white.png"
              alt="Soro meditate icon"
              fill
              sizes="80px"
              className="hidden dark:block object-contain"
            />
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-semibold font-serif italic text-center mb-12 text-foreground">
          Start Feeling Better Today
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {works.map((work, index) => (
            <motion.div
              key={work.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group relative"
            >
              <div className="rounded-2xl text-center h-full p-8 bg-white dark:bg-primary-900/10 border border-black/5 dark:border-white/10 transition-colors duration-300">
                {/* Decorative number background */}
                <div className="absolute top-0 left-0 w-16 h-16 rounded-br-2xl opacity-10 bg-primary" />

                <div className="flex justify-center mb-6 relative">
                  {/* Image container with decorative overlay */}
                  <div className="relative w-24 h-24">
                    {/* Decorative background shape */}
                    <div className="absolute inset-0 rounded-full transform rotate-45 opacity-20 group-hover:opacity-30 transition-opacity duration-300 bg-primary/10" />

                    {/* Image with overlay effect */}
                    <div className="relative w-full h-full rounded-full overflow-hidden border-4 border-white dark:border-gray-800 shadow-lg bg-white dark:bg-gray-800">
                      <div className="absolute inset-0 bg-linear-to-br from-primary/10 to-transparent z-10" />

                      {/* Dual Image Render for SSR */}
                      <Image
                        src={work.lightImg}
                        alt={`Step ${index + 1}`}
                        fill
                        sizes="192px"
                        className="block dark:hidden object-contain p-4 relative z-0"
                      />
                      <Image
                        src={work.darkImg}
                        alt={`Step ${index + 1}`}
                        fill
                        sizes="192px"
                        className="hidden dark:block object-contain p-4 relative z-0"
                      />
                    </div>

                    {/* Step number badge */}
                    <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm z-20 bg-primary">
                      {index + 1}
                    </div>
                  </div>
                </div>

                <p className="text-sm sm:text-base mt-6 text-gray-900 dark:text-gray-300">
                  {work.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
