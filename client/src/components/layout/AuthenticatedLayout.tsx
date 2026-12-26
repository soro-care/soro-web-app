'use client';
// Compatibility wrapper: authenticated route layouts own navigation and access checks.
export function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
