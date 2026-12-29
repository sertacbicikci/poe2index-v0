import { getOfficialDivineQuotes } from "@poe2/core";
import type { CurrencyExchangeMarket } from "@poe2/core";

type Point = { hour: number; mirror: number | null; exalted: number | null };
const REQUEST_BUDGET_MS = 9000;
const UPSTREAM_TIMEOUT_MS = 5000;
const CONCURRENCY = 4;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const league = params.get("league")?.trim();
  if (!league || league.length > 100)
    return Response.json({ error: "League required" }, { status: 400 });
  const period = params.get("period") ?? "24H";
  if (!["24H", "3D", "7D"].includes(period))
    return Response.json({ error: "Invalid period" }, { status: 400 });

  const latest = Math.floor(Date.now() / 3600000) * 3600 - 3600;
  const count = period === "7D" ? 7 : period === "3D" ? 3 : 24;
  const step = period === "24H" ? 3600 : 86400;
  const points: Point[] = Array.from({ length: count + 1 }, (_, i) => ({
    hour: latest - (count - i) * step,
    mirror: null,
    exalted: null,
  }));

  // Prioritize the newest snapshots and keep the entire request bounded,
  // even if several upstream files are slow or unavailable.
  const deadline = Date.now() + REQUEST_BUDGET_MS;
  let next = points.length - 1;
  async function worker() {
    while (next >= 0 && !request.signal.aborted) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) return;
      const index = next--;
      const hour = points[index]!.hour;
      try {
        const response = await fetch(
          "https://web.poecdn.com/api/currency-exchange/poe2/" + hour,
          {
            next: { revalidate: hour === latest ? 300 : 86400 },
            signal: AbortSignal.any([
              request.signal,
              AbortSignal.timeout(Math.min(UPSTREAM_TIMEOUT_MS, remaining)),
            ]),
          },
        );
        if (!response.ok) continue;
        const data = (await response.json()) as { markets?: CurrencyExchangeMarket[] };
        const quotes = getOfficialDivineQuotes(data.markets ?? [], league!);
        const rate = (id: string) => {
          const v = quotes.find((q) => q.id === id)?.averagePerDivine;
          return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
        };
        const mirror = rate("mirror");
        points[index] = { hour, mirror: mirror === null ? null : 1 / mirror, exalted: rate("exalted") };
      } catch {
        // Leave the missing snapshot as null; never synthesize a price.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, points.length) }, worker));

  const available = points.filter((p) => p.mirror !== null || p.exalted !== null).length;
  if (!available) {
    return Response.json(
      { error: "Hourly history unavailable", league, partial: true, points },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "30" } },
    );
  }
  const partial = points.some((p) => p.mirror === null || p.exalted === null);
  return Response.json(
    { league, points, partial, checkedAt: new Date().toISOString() },
    {
      headers: {
        "Cache-Control": partial
          ? "public, s-maxage=30"
          : "public, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
}
