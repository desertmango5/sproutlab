/**
 * All dates and sessions are computed in the farm's timezone, never the
 * server's. Vercel runs in UTC, so anything using the server clock directly
 * rolls over to tomorrow in the late afternoon and files a PM check-in
 * under the wrong day.
 */
export const FARM_TZ = process.env.NEXT_PUBLIC_FARM_TZ ?? "America/Phoenix";

export type SessionId = "AM" | "PM";

type Parts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function partsIn(tz: string, at: Date): Parts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const map = Object.fromEntries(
    fmt.formatToParts(at).map((p) => [p.type, p.value]),
  );

  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    // Intl can render midnight as "24" in some locales.
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function offsetMs(tz: string, at: Date): number {
  const p = partsIn(tz, at);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - at.getTime();
}

/** Today's date in the farm's timezone, as YYYY-MM-DD. */
export function farmDate(now = new Date()): string {
  const p = partsIn(FARM_TZ, now);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function farmSession(now = new Date()): SessionId {
  return partsIn(FARM_TZ, now).hour < 12 ? "AM" : "PM";
}

/** "SUN, AUG 2" for the dashboard masthead. */
export function farmStamp(now = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: FARM_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  })
    .format(now)
    .toUpperCase();
}

/** "AUG 2" and "16:56", both in farm time. */
export function farmDateTime(iso: string): { date: string; time: string } {
  const at = new Date(iso);
  return {
    date: new Intl.DateTimeFormat("en-US", {
      timeZone: FARM_TZ,
      day: "numeric",
      month: "short",
    })
      .format(at)
      .toUpperCase(),
    time: new Intl.DateTimeFormat("en-GB", {
      timeZone: FARM_TZ,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(at),
  };
}

/**
 * Wall-clock time entered on the form ("2026-08-02T16:56") is farm-local.
 * Converts it to the correct instant regardless of where the server runs.
 */
export function farmWallTimeToUtc(wall: string): Date {
  const naive = new Date(`${wall}:00Z`);
  // One correction pass, then a second in case the first crossed a DST edge.
  let instant = new Date(naive.getTime() - offsetMs(FARM_TZ, naive));
  instant = new Date(naive.getTime() - offsetMs(FARM_TZ, instant));
  return instant;
}

/**
 * Days since sowing, counting the sow day as day 1 — measured in farm
 * calendar days, so it ticks over at midnight rather than at the hour
 * the tray happened to be sown.
 */
export function dayCount(sownAt: string, now = new Date()): number {
  const a = partsIn(FARM_TZ, new Date(sownAt));
  const b = partsIn(FARM_TZ, now);

  const sownDay = Date.UTC(a.year, a.month - 1, a.day);
  const today = Date.UTC(b.year, b.month - 1, b.day);

  return Math.max(1, Math.round((today - sownDay) / 86_400_000) + 1);
}
