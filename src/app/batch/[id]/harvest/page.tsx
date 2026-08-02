import { notFound } from "next/navigation";
import { HarvestFlow } from "@/components/HarvestFlow";
import { findBatch } from "@/lib/mock";

export default async function HarvestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const batch = findBatch(id);
  if (!batch) notFound();

  return <HarvestFlow batch={batch} />;
}
