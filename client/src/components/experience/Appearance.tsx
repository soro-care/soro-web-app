'use client';
import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { usePreferences } from './shared';
export function Appearance({ children }: { children: React.ReactNode }) {
  const { data } = usePreferences();
  useEffect(() => {
    const viewport = window.visualViewport,
      baseline = window.innerHeight;
    const update = () => {
      const height = viewport?.height || window.innerHeight;
      document.documentElement.style.setProperty('--app-viewport-height', `${height}px`);
      const focused = document.activeElement?.tagName;
      document.documentElement.dataset.keyboard = String(
        (focused === 'TEXTAREA' || focused === 'INPUT') && height < baseline - 150,
      );
    };
    update();
    viewport?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
      document.documentElement.style.removeProperty('--app-viewport-height');
      delete document.documentElement.dataset.keyboard;
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.quiet = String(!!data?.quietAppearance);
    document.documentElement.dataset.reducedMotion = String(!!data?.reducedMotion);
    return () => {
      delete document.documentElement.dataset.quiet;
      delete document.documentElement.dataset.reducedMotion;
    };
  }, [data?.quietAppearance, data?.reducedMotion]);
  return (
    <MotionConfig reducedMotion={data?.reducedMotion ? 'always' : 'user'}>{children}</MotionConfig>
  );
}
