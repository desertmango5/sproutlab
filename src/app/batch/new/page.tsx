import { NewBatchForm } from "@/components/NewBatchForm";

export default async function NewBatchPage({
  searchParams,
}: {
  searchParams: Promise<{ tray?: string }>;
}) {
  const { tray } = await searchParams;
  return <NewBatchForm tray={tray === "B" ? "B" : "A"} />;
}
