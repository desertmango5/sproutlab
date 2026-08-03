import Link from "next/link";
import { SupplyForm } from "@/components/SupplyForm";
import {
  listMediums,
  listPurchases,
  listSuppliers,
  listVarieties,
  type Purchase,
} from "@/lib/db/queries";

const SECTIONS = [
  { kind: "seed" as const, label: "Seed" },
  { kind: "medium" as const, label: "Medium" },
  { kind: "other" as const, label: "Other" },
];

function money(n: number) {
  return `$${n.toFixed(2)}`;
}

function Row({ purchase }: { purchase: Purchase }) {
  const meta = [
    purchase.supplier,
    purchase.lot,
    // Stored as a plain date, so it's formatted without a timezone at all.
    new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC" })
      .format(new Date(`${purchase.purchasedOn}T00:00:00Z`))
      .toUpperCase(),
  ].filter(Boolean);

  return (
    <li className="flex items-baseline justify-between gap-4 border-t border-line-soft py-4">
      <div className="min-w-0">
        <div className="text-[15px]">{purchase.what}</div>
        <div className="tnum mt-1 text-[11px] tracking-wider text-faint">
          {meta.join(" · ")}
          {purchase.grams !== null && ` · ${purchase.grams} G`}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="tnum text-[15px]">{money(purchase.price)}</div>
        {purchase.costPerGram !== null && (
          <div className="tnum mt-1 text-[11px] text-faint">
            ${purchase.costPerGram.toFixed(4)}/g
          </div>
        )}
      </div>
    </li>
  );
}

export default async function SuppliesPage() {
  const [purchases, varieties, mediums, suppliers] = await Promise.all([
    listPurchases(),
    listVarieties(),
    listMediums(),
    listSuppliers(),
  ]);

  const total = purchases.reduce((sum, p) => sum + p.price, 0);

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 pt-6 pb-16 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          className="text-[13px] text-faint transition-colors hover:text-dim"
        >
          ← Dashboard
        </Link>
        <span className="label-micro">Supplies</span>
      </header>

      <section className="rise mt-10">
        <h1 className="text-[32px] leading-[1.05] font-medium tracking-[-0.03em]">
          What we&rsquo;ve spent
        </h1>
        <p className="tnum mt-3 text-[15px] text-dim">
          {money(total)} across {purchases.length} purchase
          {purchases.length === 1 ? "" : "s"}
        </p>
      </section>

      <div className="rise mt-9" style={{ animationDelay: "80ms" }}>
        <SupplyForm
          varieties={varieties.map((v) => v.name)}
          mediums={mediums.map((m) => m.name)}
          suppliers={suppliers.map((s) => s.name)}
        />
      </div>

      {purchases.length === 0 ? (
        <p className="mt-12 text-[14px] text-faint">
          Nothing logged yet. Seed and medium purchases are what batch costs
          are calculated from.
        </p>
      ) : (
        SECTIONS.map((section, i) => {
          const rows = purchases.filter((p) => p.kind === section.kind);
          if (rows.length === 0) return null;

          return (
            <section
              key={section.kind}
              className="rise mt-12"
              style={{ animationDelay: `${140 + i * 60}ms` }}
            >
              <h2 className="label-micro">{section.label}</h2>
              <ul className="mt-4">
                {rows.map((p) => (
                  <Row key={p.id} purchase={p} />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
