// One conservative text rule for both chat and community moderation; not a clinical assessment.
export function needsUrgentSupport(text: string): boolean {
  return /suicid|kill myself|end my life|want to die|better off dead|hurt myself|self[ -]?harm|overdos|kill (him|her|them|someone)|hurt someone|no reason to live|i wan die|i want die/i.test(
    text,
  );
}
export const URGENT_SUPPORT =
  'I’m sorry things feel so difficult. If you might hurt yourself or someone else, or are in immediate danger, contact local emergency services or go to the nearest emergency department now. If possible, stay with someone you trust and move away from anything you could use to hurt yourself. In Nigeria, She Writes Woman publishes a 24/7 support line: 0800 800 2000. Soro AI cannot provide emergency care; this conversation is not monitored. Support is available whether or not a text rule flags your message.';
export const SUPPORT_RESOURCES = [
  {
    id: 'sww',
    name: 'She Writes Woman',
    type: 'hotline',
    phone: '08008002000',
    description:
      'Mental health support in Nigeria. Availability is published by the organisation; connection is not guaranteed.',
    hours: '24 hours, every day (as published)',
    available24_7: true,
    sourceUrl: 'https://www.shewriteswoman.org/',
    verifiedAt: '2026-10-10',
    verification: 'Official website checked; live line not tested',
    professionalReview: 'Pending',
  },
  {
    id: 'mani',
    name: 'Mentally Aware Nigeria Initiative',
    type: 'hotline',
    phone: '08091116264',
    description: 'Support and information in Nigeria. Use emergency care for immediate danger.',
    hours: 'Monday–Friday, 09:00–17:00 WAT (as published)',
    available24_7: false,
    sourceUrl: 'https://mentallyaware.org/get-screened/',
    verifiedAt: '2026-10-10',
    verification: 'Official website checked; live line not tested',
    professionalReview: 'Pending',
  },
  {
    id: 'directory',
    name: 'Find a Helpline',
    type: 'website',
    url: 'https://findahelpline.com/countries/ng',
    description: 'Check available local support services and their current hours.',
    hours: 'Directory; service hours vary',
    available24_7: false,
    sourceUrl: 'https://findahelpline.com/countries/ng',
    verifiedAt: '2026-10-10',
    verification: 'Directory link; check provider details',
    professionalReview: 'Pending',
  },
];
export function safetyResources() {
  return {
    resources: SUPPORT_RESOURCES,
    localResources: [],
    message:
      'In immediate danger, use local emergency services or the nearest emergency department. Soro chat, journals and community posts are not continuously monitored. Automated rules and AI can miss urgent situations. Support is always accessible.',
    professionalReview: 'Pending qualified Nigerian clinician review',
    monitoring: 'Not continuously monitored',
  };
}
