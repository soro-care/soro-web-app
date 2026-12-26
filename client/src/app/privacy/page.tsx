import { UnauthenticatedLayout } from '@/components/layout/UnauthenticatedLayout';
import Link from 'next/link';
const sections = [
  [
    'Private writing and check-ins',
    'Mood notes, journal entries, saved AI messages, optional memories and assessment answers are encrypted in SORO’s database. Authorized server processes can decrypt them to provide the feature; this is not end-to-end encryption. Mood, activity and account metadata are also stored. Public Echo stories and comments are community content, so avoid identifying details.',
  ],
  [
    'You choose what to share with AI',
    'AI replies require your agreement before the selected conversation is sent to the active provider shown on screen. Recent messages and any memories you explicitly enable may be included. Journals are not automatically included. Mood reflections require separate agreement, and including your notes is optional. The current hosted buddy uses Groq; data leaves SORO’s server and may be processed in the United States. SORO’s operator has confirmed Zero Data Retention is enabled. Provider usage metadata and applicable legal requirements may still apply.',
  ],
  [
    'Memory, assessments and research',
    'AI memory is off by default. You can inspect, edit, delete or revoke saved memories in Safe space. Initial questions are optional; progressive check-ins and professional intake are separate records. A research-readiness preference does not authorize research sharing. Research use requires a defined, reviewed study and specific consent.',
  ],
  [
    'Community identity and controls',
    'Echoes uses a stable pseudonym linked privately to your account. A pseudonym does not make content untraceable to SORO or guarantee that others cannot recognize you. Sharing follows story visibility and moderation rules; small-circle content is restricted to members. You can report content and block accounts. Communities and conversations are not continuously monitored, and automated checks can miss urgent situations.',
  ],
  [
    'Access, export and deletion',
    'Profile settings lets you export your account data, including private writing and associated pseudonymous chat records, and request deletion using your current password. Deletion removes linked records from the active database and cancels pending account emails. It does not instantly remove external media, previously delivered email, copies another person made, provider metadata or backups. Some historic anonymous content predates account-linked identities and cannot reliably be attributed to an account. Contact support for those cases.',
  ],
  [
    'Staff access and operational records',
    'Administrative access is restricted by role. Sensitive assessment answers are excluded from routine administrative listings, and relevant access and review actions are audited. Email delivery uses Gmail and stores delivery status; accepted by Gmail does not by itself confirm inbox receipt. Infrastructure providers may retain operational logs and backups. SORO still needs a published retention schedule and a complete legal privacy policy before a broad public launch.',
  ],
];
export default function PrivacyPage() {
  return (
    <UnauthenticatedLayout>
      <article className="page-container min-h-[65dvh] pt-32 pb-20">
        <div className="max-w-3xl">
          <h1 className="section-title">Your information, your choices</h1>
          <p className="mt-5 text-sm text-muted-foreground">
            Feature information updated 10 October 2026.
          </p>
          <p className="mt-5 leading-7 text-muted-foreground">
            This explains the current application controls. SORO does not diagnose conditions or
            predict clinical outcomes. This page is not a substitute for a completed legal privacy
            policy.
          </p>
          {sections.map(([title, body]) => (
            <section className="mt-8" key={title}>
              <h2 className="text-xl font-bold">{title}</h2>
              <p className="mt-3 leading-7 text-muted-foreground">{body}</p>
            </section>
          ))}
          <p className="mt-6 leading-7">
            <a
              className="text-primary underline"
              href="https://console.groq.com/docs/your-data"
              target="_blank"
              rel="noopener noreferrer"
            >
              Groq’s data information
            </a>
          </p>
          <Link href="/support" className="mt-6 inline-block font-semibold text-primary underline">
            Contact SORO about your information
          </Link>
          <Link
            href="/help-now"
            className="ml-0 mt-6 block font-semibold text-primary underline sm:ml-6 sm:inline-block"
          >
            Get support anytime
          </Link>
        </div>
      </article>
    </UnauthenticatedLayout>
  );
}
