import { EchoShareExperience } from '@/components/experience/EchoShareExperience';

type SharePageProps = {
  searchParams: Promise<{ room?: string | string[] }>;
};

export default async function ShareEchoPage({ searchParams }: SharePageProps) {
  const { room } = await searchParams;
  const initialRoom = Array.isArray(room) ? room[0] : room;
  return <EchoShareExperience key={initialRoom || 'default'} initialRoom={initialRoom} />;
}
