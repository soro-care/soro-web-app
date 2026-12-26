import { DropEditor } from '@/components/workspace/DropEditor';
export default async function EditDropPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DropEditor id={id} />;
}
