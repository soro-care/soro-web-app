export const ACTIVITIES = [
  {
    key: 'breathing',
    title: 'Breathe gently',
    description: 'A comfortable rhythm. No holding your breath.',
    kind: 'breathing',
    seconds: 300,
    minSeconds: 30,
    inhale: 5,
    exhale: 5,
    steps: [
      'Sit comfortably with your feet supported.',
      'Breathe in gently, only as deeply as comfortable.',
      'Let the breath flow out without forcing it.',
      'Skip the counts or stop if you feel dizzy or uncomfortable.',
    ],
    source:
      'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/',
  },
  {
    key: 'slow-breathing',
    title: 'An easy exhale',
    description: 'Try a slightly longer exhale if it feels comfortable.',
    kind: 'breathing',
    seconds: 120,
    minSeconds: 30,
    inhale: 4,
    exhale: 6,
    steps: [
      'Relax your shoulders.',
      'Breathe in comfortably; the timer is a guide.',
      'Let the breath out gently.',
      'Return to your natural rhythm whenever you prefer.',
    ],
    source:
      'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/',
  },
  {
    key: 'grounding',
    title: 'Come back to now',
    description: 'Notice the space around you, one sense at a time.',
    kind: 'steps',
    seconds: 60,
    minSeconds: 20,
    steps: [
      'Notice five things you can see.',
      'Notice four things you can feel against your body.',
      'Notice three sounds.',
      'Notice two scents, or two colours if scents are uncomfortable.',
      'Notice one taste, or take a comfortable breath.',
    ],
    source: 'https://www.who.int/publications/i/item/9789240003927',
  },
  {
    key: 'values',
    title: 'One kind next step',
    description: 'Choose a tiny action connected to what matters to you.',
    kind: 'steps',
    seconds: 60,
    minSeconds: 15,
    steps: [
      'Name something that matters to you: connection, care, learning or rest.',
      'Notice any difficult thought without having to argue with it.',
      'Pick one small action you can realistically take today.',
      'You can choose to rest. There is no perfect answer.',
    ],
    source: 'https://www.who.int/publications/i/item/9789240003927',
  },
  {
    key: 'unhook',
    title: 'Make room for a thought',
    description: 'A thought can be noticed without being followed.',
    kind: 'steps',
    seconds: 60,
    minSeconds: 15,
    steps: [
      'Notice what your mind is saying.',
      'Try: “I am noticing the thought that…”',
      'Feel your feet or the support under you.',
      'Bring attention to one small thing you want to do next.',
    ],
    source: 'https://www.who.int/publications/i/item/9789240003927',
  },
];
export const SCENARIOS = [
  {
    key: 'scenario-group-chat',
    title: 'The quiet group chat',
    setting: 'Fictional everyday moment',
    prompt:
      'You share some news in the group chat. Hours pass and nobody replies. Your mind starts filling in the blanks.',
    choices: [
      {
        label: '“They must be tired of me.”',
        reflection:
          'That thought can sting. Silence has many possible explanations; this moment does not tell us which is true.',
        next: 'Name what you feel, then consider a gentle check-in with one trusted person.',
      },
      {
        label: 'Give it time and do something grounding.',
        reflection:
          'Making room for uncertainty can help. Taking a pause is a choice, not a test you have to pass.',
        next: 'Try one minute of grounding, or return to something you enjoy.',
      },
      {
        label: 'Ask one friend how their day is going.',
        reflection: 'A small, direct connection can give you more information than guessing.',
        next: 'Practise: “Hey, how are you? I’d like to catch up when you have space.”',
      },
    ],
  },
  {
    key: 'scenario-busy-day',
    title: 'Another “small favour”',
    setting: 'Fictional everyday moment',
    prompt:
      'Your day is already full. Someone asks you for another favour, and you feel guilty about saying no.',
    choices: [
      {
        label: 'Say yes, even though I need rest.',
        reflection: 'Wanting to help makes sense. Your own capacity also deserves care.',
        next: 'What would a realistic limit look like for you today?',
      },
      {
        label: 'Offer a smaller favour.',
        reflection: 'A boundary can include care and honesty about what you can offer.',
        next: 'Try: “I can help for ten minutes, but I can’t take this on today.”',
      },
      {
        label: 'Say no kindly.',
        reflection: 'You can care about someone and still protect your time.',
        next: 'Try: “I can’t today. I hope you find the help you need.”',
      },
    ],
  },
];
export const QUESTIONS = [
  {
    id: 'goal',
    stage: 'onboarding',
    title: 'What would feel useful right now?',
    options: [
      'A quiet place to reflect',
      'Tools for stressful moments',
      'Supportive connection',
      'Learning to support others',
      'Prefer not to say',
    ],
  },
  {
    id: 'feeling',
    stage: 'onboarding',
    title: 'How does today feel?',
    options: ['Light', 'Mixed', 'Heavy', 'Hard to name', 'Prefer not to say'],
  },
  {
    id: 'pace',
    stage: 'onboarding',
    title: 'What pace works for you?',
    options: ['A minute at a time', 'A few minutes', 'I will decide each day', 'Prefer not to say'],
  },
  {
    id: 'tool',
    stage: 'onboarding',
    title: 'What would you like to try first?',
    options: [
      'Breathing',
      'Writing',
      'Everyday stories',
      'Talking to a professional',
      'Prefer not to say',
    ],
  },
  {
    id: 'support',
    stage: 'onboarding',
    title: 'How would you prefer to connect?',
    options: [
      'Privately for now',
      'A small supported circle',
      'Professional support',
      'Not sure yet',
      'Prefer not to say',
    ],
  },
  {
    id: 'sleep',
    stage: 'progressive',
    title: 'How has sleep felt recently?',
    options: ['Restful', 'Mixed', 'Difficult', 'Prefer not to say'],
  },
  {
    id: 'energy',
    stage: 'progressive',
    title: 'How has your energy felt recently?',
    options: ['Steady', 'Variable', 'Low', 'Prefer not to say'],
  },
  {
    id: 'context',
    stage: 'progressive',
    title: 'What has been taking up space?',
    options: [
      'Work or study',
      'Relationships',
      'Money',
      'Health',
      'Something else',
      'Prefer not to say',
    ],
  },
  {
    id: 'connection',
    stage: 'progressive',
    title: 'Is there someone you feel comfortable reaching out to?',
    options: ['Yes', 'Sometimes', 'Not currently', 'Prefer not to say'],
  },
  {
    id: 'rest',
    stage: 'progressive',
    title: 'Has it been possible to take breaks?',
    options: ['Often', 'Sometimes', 'Rarely', 'Prefer not to say'],
  },
  {
    id: 'activity',
    stage: 'progressive',
    title: 'Which activity has felt helpful?',
    options: ['Writing', 'Breathing', 'Movement', 'Connection', 'None yet', 'Prefer not to say'],
  },
  {
    id: 'checkin',
    stage: 'progressive',
    title: 'Would another check-in feel useful?',
    options: ['Yes', 'Later', 'I prefer to choose myself', 'Prefer not to say'],
  },
];
