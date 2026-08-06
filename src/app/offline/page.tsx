export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-app w-full max-w-[400px] flex-col justify-center px-6 pb-20">
      <span className="text-[15px] font-medium tracking-[-0.02em]">
        Sprout<span className="text-accent">Lab</span>
      </span>
      <h1 className="mt-8 text-[28px] leading-[1.1] font-medium tracking-[-0.025em]">
        No connection
      </h1>
      <p className="mt-3.5 text-[15px] leading-relaxed text-dim">
        SproutLab reads live from the database, so it won&rsquo;t show you a
        stale copy of your grow. Reconnect and try again.
      </p>
    </div>
  );
}
