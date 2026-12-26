// ============================================
// 📁 FILE: src/components/layout/UnauthenticatedLayout.tsx
// Unauthenticated Pages Layout with Navigation and Footer
// ============================================

'use client';

import { Footer } from './Footer';
import { Navbar } from './Navbar';

// src/components/layout/UnauthenticatedLayout.tsx
export function UnauthenticatedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen selection:bg-indigo-100 selection:text-indigo-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-lg focus:bg-background focus:p-4"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="relative z-10">
        {children}
      </main>
      <Footer />
    </div>
  );
}
