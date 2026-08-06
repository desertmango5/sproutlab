import Link from "next/link";
import { CheckInFlow } from "@/components/CheckInFlow";
import { listActiveBatches } from "@/lib/db/queries";
import { currentSession } from "@/lib/db/types";

export default async function CheckInPage() {
  const batches = await listActiveBatches();

  if (batches.length === 0) {
    return (
      <div className="mx-auto flex min-h-app w-full max-w-[560px] flex-col justify-center px-5 sm:px-8">
        <h1 className="text-[28px] leading-[1.1] font-medium tracking-[-0.025em]">
          Nothing growing right now
        </h1>
        <p className="mt-3 text-[14px] text-dim">
          Start a batch and check-ins will have something to record.
        </p>
        <Link
          href="/"
          className="mt-8 flex h-[46px] items-center justify-center rounded-xl border border-line-soft text-[14px] text-dim transition-colors hover:border-line"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  return <CheckInFlow batches={batches} session={currentSession()} />;
}
