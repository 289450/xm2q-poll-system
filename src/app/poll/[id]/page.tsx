import VoteForm from "@/components/vote-form";

export default async function PollDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <VoteForm pollId={id} />;
}
