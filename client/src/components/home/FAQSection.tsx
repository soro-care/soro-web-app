'use client';

import { Heart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';

const faqs = [
  {
    question: 'What is Sọ̀rọ̀?',
    answer:
      "Sọ̀rọ̀ (Speak in Yoruba) is an innovative digital mental health platform designed to support medical students through anonymous peer counseling, wellness resources, and thoughtful wellness content. It's stigma-free, private, and always available.",
  },
  {
    question: 'Who can use Soro?',
    answer:
      'Soro offers mental wellness tools, peer support, and professional care for people seeking a little support. You can create an account using any valid email address.',
  },
  {
    question: 'Are the counseling sessions truly anonymous?',
    answer:
      'Yes. Both students and peer counselors remain anonymous during sessions. This design reduces stigma and creates a safe space where students can open up without fear of judgment.',
  },
  {
    question: 'Who are the peer counselors on Soro?',
    answer:
      "They are recent graduates of ILUMSA's Mental Health & Counseling Bootcamp, trained in basic peer support and equipped to help fellow students with mental health concerns in a respectful, compassionate manner.",
  },
  {
    question: 'What kind of help can I get on Soro?',
    answer:
      "You can talk to a peer counselor about stress, anxiety, low mood, burnout, or just to let something off your chest. You can also use Soro's self-help tools like mood tracking, reflective journaling, and our mental health blog — Soro Drops.",
  },
];

export function FAQSection() {
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

  const toggleFaqAccordion = (index: number) => {
    setActiveFaqIndex(activeFaqIndex === index ? null : index);
  };

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-linear-to-b from-[#f0f9f8] to-white dark:from-black/5 dark:to-transparent transition-colors duration-300">
      <div className="max-w-4xl mx-auto text-center">
        {/* FAQ Icon */}
        <div className="inline-block max-w-full">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto relative mb-4">
            <Image
              src="/faq.png"
              alt="Soro faqs icon"
              fill
              sizes="80px"
              className="block dark:hidden object-contain"
            />
            <Image
              src="/faq-white.png"
              alt="Soro faqs icon"
              fill
              sizes="80px"
              className="hidden dark:block object-contain"
            />
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-semibold font-serif italic text-center mb-12 text-foreground">
          Questions you Might Have
        </h2>

        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const isActive = activeFaqIndex === index;

            return (
              <div
                key={index}
                className={`
                  rounded-xl overflow-hidden transition-all duration-300
                  border ${isActive ? 'border-primary/30 dark:border-white/20 shadow-lg' : 'border-primary/20 dark:border-white/10 shadow-none'}
                  ${isActive ? 'bg-white dark:bg-white/10' : 'bg-white/80 dark:bg-white/5'}
                `}
              >
                {/* FIX: Added text-left directly to the button */}
                <button
                  className="w-full flex justify-between items-center p-6 focus:outline-none text-gray-900 dark:text-gray-50 text-left"
                  onClick={() => toggleFaqAccordion(index)}
                  aria-expanded={isActive}
                  aria-controls={`faq-answer-${index}`}
                >
                  <h3 className="text-lg sm:text-xl font-medium pr-4">{faq.question}</h3>
                  <span className="text-primary shrink-0">
                    {isActive ? (
                      <FiChevronUp className="w-6 h-6" />
                    ) : (
                      <FiChevronDown className="w-6 h-6" />
                    )}
                  </span>
                </button>

                <div
                  id={`faq-answer-${index}`}
                  hidden={!isActive}
                  className={`transition-all duration-300 overflow-hidden ${
                    isActive ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  {/* FIX: Added text-left directly to the answer wrapper */}
                  <div className="px-6 pb-6 pt-2 text-gray-600 dark:text-gray-300 text-left">
                    <p className="leading-relaxed">{faq.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* SafeSpace CTA */}
        <div className="mt-16 text-center mb-0 pb-0">
          <div className="space-y-8 max-w-2xl mx-auto">
            {/* Anchor Icon */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto relative">
              <Image
                src="/anchor.png"
                alt="Soro anchor icon"
                fill
                sizes="80px"
                className="block dark:hidden object-contain"
              />
              <Image
                src="/anchor-white.png"
                alt="Soro anchor icon"
                fill
                sizes="80px"
                className="hidden dark:block object-contain"
              />
            </div>

            <h2 className="text-2xl sm:text-3xl font-semibold font-serif italic text-center text-foreground">
              Need immediate support or wellness tools?
            </h2>
            <p className="text-lg mb-8 px-4 text-gray-600 dark:text-gray-300">
              Find your next step with SafeSpace and explore support from Soro.
            </p>

            <div>
              <Link
                href="/safespace"
                className="w-fit py-4 px-6 sm:px-10 rounded-full font-semibold text-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center mx-auto gap-2 bg-primary text-primary-foreground hover:bg-primary-600"
              >
                Access SafeSpace
                <Heart className="h-6 w-6" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
