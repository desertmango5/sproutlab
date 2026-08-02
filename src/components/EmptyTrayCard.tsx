import Link from "next/link";

export function EmptyTrayCard({
  trayId,
  delay = 0,
}: {
  trayId: "A" | "B";
  delay?: number;
}) {
  return (
    <Link
      href={`/batch/new?tray=${trayId}`}
      className="rise group flex min-h-[220px] flex-col justify-between rounded-[18px] border border-dashed border-line-soft p-6 transition-colors duration-300 hover:border-line sm:p-7"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="label-micro">Tray {trayId}</span>
      <span className="text-[17px] font-medium text-dim transition-colors duration-300 group-hover:text-ink">
        Start a batch →
      </span>
    </Link>
  );
}
