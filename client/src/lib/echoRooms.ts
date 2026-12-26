import type { EchoRoomSlug } from './api/echo';

export type EchoRoomOption = readonly [slug: EchoRoomSlug, label: string, description: string];

export type EchoRoomGroup = {
  key: 'heavy' | 'light';
  title: string;
  description: string;
  rooms: readonly EchoRoomOption[];
};

export const ECHO_ROOM_GROUPS = [
  {
    key: 'heavy',
    title: 'Heavy Room',
    description: 'For the days that weigh on you.',
    rooms: [
      ['pressure', 'Too much pressure', 'When everything feels urgent or piled up.'],
      ['burnout', 'Running low', 'For tiredness that deserves patience.'],
      ['not-enough', 'Not enough', 'When comparison makes your effort hard to see.'],
      ['silence', 'Feeling unseen', 'When you want connection but do not know how to ask.'],
      ['rage', 'Frustration', 'A place to put difficult feelings into words with care.'],
      ['exhaustion', 'Deeply tired', 'For the days when simply arriving is a lot.'],
    ],
  },
  {
    key: 'light',
    title: 'Light Room',
    description: 'For hope, gratitude and small wins.',
    rooms: [
      ['gratitude', 'Gratitude', 'Small things you want to remember.'],
      ['victory', 'Small wins', 'Celebrate effort, even when it is quiet.'],
      ['hope', 'A little hope', 'Make room for what could feel possible.'],
      ['resilience', 'Finding your feet', 'Stories about adapting at your own pace.'],
    ],
  },
] as const satisfies readonly EchoRoomGroup[];

export const ECHO_ROOMS: readonly EchoRoomOption[] = ECHO_ROOM_GROUPS.reduce((rooms, group) => {
  rooms.push(...group.rooms);
  return rooms;
}, [] as EchoRoomOption[]);

export function isEchoRoomSlug(value: string): value is EchoRoomSlug {
  return ECHO_ROOMS.some(([slug]) => slug === value);
}
