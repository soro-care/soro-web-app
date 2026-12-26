import { AboutSection } from '@/components/home/AboutSection';
import { BlogSection } from '@/components/home/BlogSection';
import { FAQSection } from '@/components/home/FAQSection';
import { FeaturesSection } from '@/components/home/FeaturesSection';
import { HeroSection } from '@/components/home/HeroSection';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { VideoSection } from '@/components/home/VideoSection';
import { UnauthenticatedLayout } from '@/components/layout/UnauthenticatedLayout';

export default function HomePage() {
  return (
    <UnauthenticatedLayout>
      <div className="min-h-screen">
        <HeroSection />
        <AboutSection />
        <FeaturesSection />
        <HowItWorksSection />
        <VideoSection />
        <BlogSection />
        <FAQSection />
      </div>
    </UnauthenticatedLayout>
  );
}
