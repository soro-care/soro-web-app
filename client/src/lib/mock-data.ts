// --- TYPES ---
type Mood = { label: string; emoji: string; color: string; border: string };
type Session = {
  id: string;
  type: string;
  peer: string;
  date: string;
  time: string;
  meetingLink: string;
} | null;
type PSNStatus = {
  status: string;
  currentStep: number;
  totalSteps: number;
  stepName: string;
  message: string;
};
type EchoThread = { id: string; title: string; activeUsers: number; isAnonymous: boolean };

// --- MOCK DATA ---
export const MOODS_DATA: Mood[] = [
  {
    label: 'Terrible',
    emoji: '😫',
    color: 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400',
    border: 'border-red-200 dark:border-red-500/30',
  },
  {
    label: 'Bad',
    emoji: '😔',
    color: 'bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400',
    border: 'border-orange-200 dark:border-orange-500/30',
  },
  {
    label: 'Okay',
    emoji: '😐',
    color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-500/20 dark:text-yellow-400',
    border: 'border-yellow-200 dark:border-yellow-500/30',
  },
  {
    label: 'Good',
    emoji: '🙂',
    color: 'bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400',
    border: 'border-green-200 dark:border-green-500/30',
  },
  {
    label: 'Awesome',
    emoji: '🤩',
    color: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-300',
    border: 'border-primary/20 dark:border-primary/30',
  },
];

export const MOCK_UPCOMING_SESSION: Session = {
  id: 'sess_001',
  type: 'Peer Counseling',
  peer: 'Sarah M.',
  date: 'Today, Feb 18',
  time: '6:00 PM WAT',
  meetingLink: '#',
};

// Change to `null` to see the empty state UI!
// export const MOCK_UPCOMING_SESSION: Session = null;

export const MOCK_PSN_APPLICATION: PSNStatus = {
  status: 'Application Pending',
  currentStep: 2,
  totalSteps: 4,
  stepName: 'Profile Review',
  message:
    'Your application to become a certified peer counselor is currently under review by the admin team.',
};

export const MOCK_TRENDING_ECHO: EchoThread = {
  id: 'echo_089',
  title: `"I failed Anatomy. How do I tell my parents?"`,
  activeUsers: 45,
  isAnonymous: true,
};
