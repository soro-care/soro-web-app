import { redirect } from 'next/navigation';

type RoomAliasPageProps = {
  params: Promise<{ room: string }>;
};

export default async function EchoRoomAliasPage({ params }: RoomAliasPageProps) {
  const { room } = await params;
  redirect(`/echoes/${room.replaceAll('_', '-')}`);
}
