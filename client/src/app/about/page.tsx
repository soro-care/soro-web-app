'use client';

import { AboutVideo } from '@/components/home/AboutVideo';
import { Button } from '@/components/ui/button';
import { UnauthenticatedLayout } from '@/components/layout/UnauthenticatedLayout';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, Quote, Shield, Sparkles, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

// --- ANIMATION VARIANTS ---
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' as const } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.2 } },
};

export default function AboutPage() {
  return (
    <UnauthenticatedLayout>
      <div className="min-h-screen bg-background transition-colors duration-300">
        {/* 1. HERO SECTION */}
        <section className="relative pt-32 pb-20 px-4 sm:px-6 overflow-hidden flex flex-col items-center justify-center min-h-[60vh]">
          {/* Ambient Background Glows */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 dark:bg-primary/20 blur-[120px] rounded-full pointer-events-none" />

          <div className="relative z-10 max-w-4xl mx-auto text-center">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="space-y-6"
            >
              <motion.div
                variants={fadeUp}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 dark:bg-white/10 text-primary dark:text-primary-300 font-medium text-sm mb-4"
              >
                <Sparkles className="w-4 h-4" />
                <span>Our Mission</span>
              </motion.div>

              <motion.h1
                variants={fadeUp}
                className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold font-serif italic text-foreground leading-tight"
              >
                Breaking the stigma, <br />
                <span className="text-primary">one conversation</span> at a time.
              </motion.h1>

              <motion.p
                variants={fadeUp}
                className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed"
              >
                Sọ̀rọ̀ is a sanctuary built for young people, by medical and technology professionals.
                We provide a stigma-free, confidential space to heal, connect, and grow.
              </motion.p>
            </motion.div>
          </div>
        </section>

        {/* 2. OUR STORY SECTION */}
        <section className="py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 items-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ duration: 0.8 }}
                className="w-full lg:w-1/2 relative"
              >
                <div className="relative aspect-[4/5] w-full rounded-3xl overflow-hidden shadow-2xl">
                  <div className="absolute inset-0 bg-gray-200 dark:bg-[#0a1536]" />
                  <Image
                    src="/about-community.jpg"
                    alt="Hands reaching upward against a calm blue background"
                    fill
                    className="object-cover opacity-90 mix-blend-multiply dark:mix-blend-normal"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-8 left-8 right-8">
                    <p className="text-white font-serif italic text-2xl">
                      &quot;Because every mind deserves care.&quot;
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ duration: 0.8 }}
                className="w-full lg:w-1/2 space-y-8"
              >
                <div>
                  <h2 className="text-3xl sm:text-4xl font-semibold font-serif italic text-foreground mb-6">
                    How it all started
                  </h2>
                  <div className="space-y-4 text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
                    <p>
                      The journey of Sọ̀rọ̀ began at the University of Ilorin College of Health
                      Sciences. As medical students, we saw firsthand the immense pressure, academic
                      burnout, and silent battles our peers faced daily.
                    </p>
                    <p>
                      Despite the desperate need for support, a heavy stigma surrounded mental
                      health. People were afraid to speak up. We realized that to truly help our
                      community, we needed to build a bridge between technology and compassionate
                      care.
                    </p>
                    <p>
                      Sọ̀rọ̀ (meaning &quot;Speak&quot; in Yoruba) was born. What started as a vision
                      to provide anonymous, peer-to-peer counseling has evolved into a comprehensive
                      digital health platform equipped with wellness resources and a dedicated Peer
                      Support Network (PSN).
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 3. CORE VALUES & STATS */}
        <section className="py-20 px-4 sm:px-6 bg-primary-50/50 dark:bg-white/[0.02] border-y border-black/5 dark:border-white/5 transition-colors duration-300">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
              {[
                {
                  icon: Shield,
                  title: 'Share at Your Pace',
                  desc: 'Choose what you feel comfortable sharing, in a space built for understanding.',
                },
                {
                  icon: Users,
                  title: 'Peer-Led Care',
                  desc: 'Connect with trained student peer supporters who understand the pressures of campus life.',
                },
                {
                  icon: Heart,
                  title: 'Support at Your Pace',
                  desc: 'Explore guided tools and take your next step when it feels right for you.',
                },
              ].map((value, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.2, duration: 0.5 }}
                  className="p-8 rounded-3xl bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 shadow-sm"
                >
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center mb-6 text-primary dark:text-primary-300">
                    <value.icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-3">{value.title}</h3>
                  <p className="text-gray-600 dark:text-gray-400 leading-relaxed">{value.desc}</p>
                </motion.div>
              ))}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center pt-8 border-t border-black/5 dark:border-white/10">
              {[
                { number: 'Listen', label: 'With empathy' },
                { number: 'Connect', label: 'With your peers' },
                { number: 'Zero', label: 'Judgment' },
                { number: 'Grow', label: 'At your pace' },
              ].map((stat, i) => (
                <div key={i} className="space-y-2">
                  <h4 className="text-3xl md:text-4xl font-bold text-primary dark:text-primary-300">
                    {stat.number}
                  </h4>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section-space">
          <div className="page-container">
            <div className="rounded-3xl border border-primary/15 bg-primary/10 p-6 text-center dark:bg-[#203b58] sm:p-12">
              <h2 className="section-title">Support starts with listening.</h2>
              <p className="mx-auto mt-4 max-w-2xl text-foreground/70 leading-relaxed">
                Explore the Peer Support Network and learn how to make room for honest conversations
                in your community.
              </p>
              <Button asChild className="mt-6 px-6">
                <Link href="/psn">Explore the network</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* 5. TEAM SECTION */}
        <section className="py-20 bg-gradient-to-b from-transparent to-primary/5 dark:to-primary/10 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="mb-12 text-center sm:mb-16">
              <h2 className="text-3xl sm:text-4xl font-semibold font-serif italic text-foreground mb-6">
                Meet the Minds Behind Sọ̀rọ̀
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Meet the people helping Sọ̀rọ̀ make thoughtful support easier to reach.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {[
                {
                  name: 'Dr. Awwal Aderibigbe',
                  role: 'Co-founder',
                  image: '/awwal-aderibigbe.png',
                  alt: 'Dr. Awwal Aderibigbe',
                  bio: 'Co-founded Sọ̀rọ̀ to make compassionate, stigma-free support easier to reach for young people.',
                },
                {
                  name: 'Sawyerr Dorcas',
                  role: 'Co-founder',
                  image: '/OLAMIDE.jpg',
                  alt: 'Sawyerr Dorcas',
                  bio: 'Co-building a welcoming space where young people can speak, connect, and find support at their own pace.',
                },
              ].map((person) => (
                <article
                  key={person.name}
                  className="grid overflow-hidden rounded-[2rem] border border-primary/15 bg-background shadow-sm transition-shadow hover:shadow-lg sm:grid-cols-[.9fr_1.1fr]"
                >
                  <div className="relative aspect-[4/5] w-full bg-primary/10 dark:bg-[#203b58] sm:aspect-auto sm:min-h-[23rem]">
                    <Image
                      src={person.image}
                      alt={person.alt}
                      fill
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 45vw, 25vw"
                      className="object-contain p-2 sm:p-3"
                    />
                  </div>
                  <div className="flex flex-col justify-center p-6 sm:p-8">
                    <p className="text-xs font-semibold uppercase tracking-[.15em] text-primary dark:text-primary-200">
                      {person.role}
                    </p>
                    <h3 className="mt-2 font-serif text-2xl sm:text-3xl">{person.name}</h3>
                    <p className="mt-3 max-w-sm text-sm leading-relaxed text-foreground/70">
                      {person.bio}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-12">
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="font-serif text-2xl sm:text-3xl">The people beside us</h3>
                  <p className="mt-2 text-sm text-foreground/65">
                    We’ll introduce our operations team and directors here soon.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {['Operations team', 'Director 1', 'Director 2'].map((role, index) => (
                  <article
                    key={`${role}-${index}`}
                    className="overflow-hidden rounded-3xl border border-primary/15 bg-primary/[0.045] dark:bg-primary/10"
                  >
                    <div className="flex aspect-[4/3] items-center justify-center bg-primary/5 dark:bg-[#203b58]">
                      <div className="flex size-20 items-center justify-center rounded-full bg-background text-primary shadow-sm">
                        <Users className="size-9" aria-hidden="true" />
                      </div>
                    </div>
                    <div className="p-5">
                      <p className="font-semibold">{role}</p>
                      <p className="mt-1 text-sm text-foreground/60">Portrait coming soon</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <article className="mt-8 flex flex-col items-start gap-6 rounded-[2rem] border border-primary/15 bg-primary/10 p-6 dark:bg-[#203b58] sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-background text-primary">
                  <Users className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-serif text-2xl">Built with community.</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-foreground/70">
                    The Peer Support Network brings people together to learn, listen, and make space
                    for one another.
                  </p>
                </div>
              </div>
              <Button asChild className="w-full shrink-0 sm:w-auto">
                <Link href="/psn">
                  Meet the network <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </article>
          </div>
        </section>

        <AboutVideo />

        {/* 6. TESTIMONIALS (Echoes Vibe) */}
        <section className="py-24 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto text-center">
            <Quote className="w-16 h-16 mx-auto text-primary/20 dark:text-primary/40 mb-8" />
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif italic text-foreground leading-relaxed mb-8">
              &quot;Before Sọ̀rọ̀, I felt like I was drowning in my coursework and anxiety, completely
              unable to tell my lecturers or friends. Talking anonymously to someone who actually
              understood the medical school system changed everything for me.&quot;
            </h2>
            <p className="font-bold text-gray-900 dark:text-white uppercase tracking-widest text-sm">
              — Anonymous Medical Student, UniIlorin
            </p>
          </div>
        </section>

        {/* 7. CTA SECTION */}
        <section className="py-20 px-4 sm:px-6 mb-10">
          <div className="max-w-4xl mx-auto bg-gradient-to-br from-[#0b2540] via-[#0759a9] to-[#0f65bb] rounded-[3rem] p-8 sm:p-16 text-center relative overflow-hidden shadow-2xl">
            {/* Decorative background overlay */}
            <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay" />
            <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />

            <div className="relative z-10 space-y-8">
              <h2 className="text-3xl sm:text-4xl font-bold font-serif italic text-white">
                Ready to find your safe space?
              </h2>
              <p className="text-lg text-white/80 max-w-2xl mx-auto">
                Join thousands of students finding support, sharing stories, and connecting with
                mental health professionals today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-full border border-white/60 bg-[#e7f1fb] px-8 py-4 font-bold text-[#06366b] shadow-lg ring-1 ring-[#06366b]/10 transition-all hover:bg-white dark:bg-[#8fc5ff] dark:text-[#0f1b2c] dark:hover:bg-[#b7dcff] sm:hover:scale-105"
                >
                  Create Free Account
                </Link>
                <Link
                  href="/support"
                  className="inline-flex items-center justify-center rounded-full border border-white/45 bg-white/10 px-8 py-4 font-bold text-white transition-colors hover:bg-white/20"
                >
                  Partner With Us
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </UnauthenticatedLayout>
  );
}
