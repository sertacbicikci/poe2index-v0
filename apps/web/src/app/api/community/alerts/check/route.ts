import { NextResponse } from "next/server";
import { allowsSameOriginMutation, getSessionUser, newUserId, updateDatabase } from "@/lib/community-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface QuoteInput { id?: string; name?: string; lowPerDivine?: number | null; highPerDivine?: number | null; }

export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Sign in to check price alerts." }, { status: 401 });
  let body: { league?: string; snapshotAt?: string; quotes?: QuoteInput[] };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Exchange snapshot is missing." }, { status: 400 }); }
  const league = typeof body.league === "string" ? body.league : "";
  const snapshotAt = typeof body.snapshotAt === "string" ? body.snapshotAt : "";
  const parsedSnapshot = Date.parse(snapshotAt);
  if (!league || !Number.isFinite(parsedSnapshot) || !Array.isArray(body.quotes) || body.quotes.length > 1000) {
    return NextResponse.json({ error: "Exchange snapshot is invalid." }, { status: 400 });
  }
  const rates = new Map(body.quotes.flatMap((quote) => {
    const low = Number(quote.lowPerDivine);
    const high = Number(quote.highPerDivine);
    if (!quote.id || !Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high < low) return [];
    return [[quote.id, { name: quote.name || quote.id, value: (low + high) / 2 }] as const];
  }));

  const notifications = await updateDatabase((database) => {
    const created: typeof database.notifications = [];
    for (const alert of database.priceAlerts) {
      if (alert.userId !== user.id || !alert.active || alert.league !== league || alert.lastSnapshotAt === snapshotAt) continue;
      const tick = rates.get(alert.itemId);
      if (!tick) continue;
      const matched = alert.condition === "DROPS_BELOW" ? tick.value <= alert.targetPrice : tick.value >= alert.targetPrice;
      if (matched && alert.lastMatched !== true) {
        const direction = alert.condition === "DROPS_BELOW" ? "düştü" : "yükseldi";
        const notification = {
          id: newUserId(),
          userId: user.id,
          alertId: alert.id,
          title: `${tick.name} hedef fiyatı ${direction}`,
          body: `1 Divine Orb ≈ ${new Intl.NumberFormat("en", { maximumFractionDigits: 4 }).format(tick.value)} ${tick.name} (${league}).`,
          createdAt: new Date().toISOString(),
        };
        database.notifications.push(notification);
        created.push(notification);
      }
      alert.lastMatched = matched;
      alert.lastSnapshotAt = snapshotAt;
    }
    return created;
  });
  return NextResponse.json({ notifications }, { headers: { "Cache-Control": "private, no-store" } });
}
