import { UnauthenticatedLayout } from '@/components/layout/UnauthenticatedLayout';
import Link from 'next/link';
export default function PolicyPage() {
  return (
    <UnauthenticatedLayout>
      <div className="page-container min-h-[65dvh] pt-32 pb-20">
        <div className="max-w-2xl">
          <h1 className="section-title">Terms of service</h1>
          <p className="mt-6 leading-relaxed text-foreground/70">
            The Soro team has not published this document here yet. Please contact support for the
            current policy before agreeing to it.
          </p>
          <Link
            href="/support"
            className="mt-6 inline-block font-semibold text-primary underline dark:text-primary-200"
          >
            Contact Soro support
          </Link>
        </div>
      </div>
    </UnauthenticatedLayout>
  );
}
