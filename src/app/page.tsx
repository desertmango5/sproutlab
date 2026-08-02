import { TrayCard } from "@/components/TrayCard";
import { EmptyTrayCard } from "@/components/EmptyTrayCard";
import { ACTIVE_BATCHES } from "@/lib/mock";

const TRAYS = ["A", "B"] as const;
const SECTIONS = ["Batches", "Varieties", "Supplies", "Costs"];

export default function Dashboard() {
  const now = new Date();
  const stamp = now
    .toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
    })
    .toUpperCase();
  const session = now.getHours() < 12 ? "AM" : "PM";

  return (
    <div className="mx-auto w-full max-w-[900px] px-5 pt-8 pb-16 sm:px-8 sm:pt-14">
      {/* Masthead */}
      <header className="rise flex items-baseline justify-between">
        <span className="text-[15px] font-medium tracking-[-0.02em]">
          Sprout<span className="text-chloro">Lab</span>
        </span>
        <span className="tnum text-[11px] tracking-wider text-faint">
          {stamp} · {session}
        </span>
      </header>

      <section className="mt-12 sm:mt-16">
        <div
          className="rise flex items-baseline justify-between"
          style={{ animationDelay: "60ms" }}
        >
          <h1 className="label-micro">Active trays</h1>
          <span className="label-micro">
            {ACTIVE_BATCHES.length} of {TRAYS.length}
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-5">
          {TRAYS.map((trayId, i) => {
            const batch = ACTIVE_BATCHES.find((b) => b.trayId === trayId);
            const delay = 120 + i * 90;
            return batch ? (
              <TrayCard key={trayId} batch={batch} delay={delay} />
            ) : (
              <EmptyTrayCard key={trayId} trayId={trayId} delay={delay} />
            );
          })}
        </div>
      </section>

      {/* Everything else stays out of the way until experience promotes it */}
      <nav
        className="rise mt-14 flex flex-wrap gap-x-7 gap-y-3 border-t border-line-soft pt-6"
        style={{ animationDelay: "320ms" }}
      >
        {SECTIONS.map((s) => (
          <a
            key={s}
            href="#"
            className="text-[13px] text-faint transition-colors duration-200 hover:text-dim"
          >
            {s}
          </a>
        ))}
      </nav>
    </div>
  );
}
