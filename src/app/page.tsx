import Link from "next/link";
import { TrayCard } from "@/components/TrayCard";
import { EmptyTrayCard } from "@/components/EmptyTrayCard";
import { listActiveBatches } from "@/lib/db/queries";
import { signOut } from "@/app/auth/actions";
import { currentSession } from "@/lib/db/types";

const TRAYS = ["A", "B"] as const;
const SECTIONS = [
  { label: "Batches", href: null },
  { label: "Varieties", href: null },
  { label: "Supplies", href: "/supplies" },
  { label: "Costs", href: null },
];

export default async function Dashboard() {
  const batches = await listActiveBatches();

  const now = new Date();
  const stamp = now
    .toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
    })
    .toUpperCase();

  return (
    <div className="mx-auto w-full max-w-[900px] px-5 pt-8 pb-16 sm:px-8 sm:pt-14">
      {/* Masthead */}
      <header className="rise flex items-baseline justify-between">
        <span className="text-[15px] font-medium tracking-[-0.02em]">
          Sprout<span className="text-chloro">Lab</span>
        </span>
        <span className="tnum text-[11px] tracking-wider text-faint">
          {stamp} · {currentSession(now)}
        </span>
      </header>

      <section className="mt-12 sm:mt-16">
        <div
          className="rise flex items-baseline justify-between"
          style={{ animationDelay: "60ms" }}
        >
          <h1 className="label-micro">Active trays</h1>
          <span className="label-micro">
            {batches.length} of {TRAYS.length}
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-5">
          {TRAYS.map((tray, i) => {
            const batch = batches.find((b) => b.tray === tray);
            const delay = 120 + i * 90;
            return batch ? (
              <TrayCard key={tray} batch={batch} delay={delay} />
            ) : (
              <EmptyTrayCard key={tray} trayId={tray} delay={delay} />
            );
          })}
        </div>
      </section>

      {/* Everything else stays out of the way until experience promotes it */}
      <nav
        className="rise mt-14 flex flex-wrap gap-x-7 gap-y-3 border-t border-line-soft pt-6"
        style={{ animationDelay: "320ms" }}
      >
        {SECTIONS.map((s) =>
          s.href ? (
            <Link
              key={s.label}
              href={s.href}
              className="text-[13px] text-dim transition-colors duration-200 hover:text-ink"
            >
              {s.label}
            </Link>
          ) : (
            <span
              key={s.label}
              className="cursor-default text-[13px] text-faint/50"
              title="Not built yet"
            >
              {s.label}
            </span>
          ),
        )}
        <form action={signOut} className="ml-auto">
          <button
            type="submit"
            className="text-[13px] text-faint transition-colors duration-200 hover:text-dim"
          >
            Sign out
          </button>
        </form>
      </nav>
    </div>
  );
}
