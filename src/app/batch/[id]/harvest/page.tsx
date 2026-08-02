import { notFound, redirect } from "next/navigation";
import { HarvestFlow } from "@/components/HarvestFlow";
import { getBatch } from "@/lib/db/queries";

export default async function HarvestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  // Nothing to harvest twice.
  if (batch.status !== "active") redirect(`/batch/${batch.batchCode}`);

  return <HarvestFlow batch={batch} />;
}
