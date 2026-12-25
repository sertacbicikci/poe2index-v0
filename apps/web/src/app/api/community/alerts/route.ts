import { NextResponse } from "next/server";
import { allowsSameOriginMutation, getDatabase, getSessionUser, newUserId, updateDatabase } from "@/lib/community-store";
import type { PriceAlertCondition } from "@/lib/community-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Sign in to manage price alerts." }, { status: 401 });
  const database = await getDatabase();
  const alerts = database.priceAlerts.filter((alert) => alert.userId === user.id).sort((a, b) => a.name.localeCompare(b.name));
  const notifications = database.notifications.filter((item) => item.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
  return NextResponse.json({ alerts, notifications }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Sign in to follow a currency." }, { status: 401 });
  let body: { itemId?: string; name?: string; league?: string; condition?: PriceAlertCondition; targetPrice?: number };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Choose a currency and target price." }, { status: 400 }); }
  const itemId = typeof body.itemId === "string" ? body.itemId.trim().slice(0, 120) : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  const league = typeof body.league === "string" ? body.league.trim().slice(0, 100) : "";
  const targetPrice = Number(body.targetPrice);
  const condition = body.condition;
  if (!itemId || !name || !league || !Number.isFinite(targetPrice) || targetPrice <= 0 || targetPrice > 1_000_000 || (condition !== "DROPS_BELOW" && condition !== "RISES_ABOVE")) {
    return NextResponse.json({ error: "Enter a valid currency, league, direction, and positive target." }, { status: 400 });
  }
  const alert = await updateDatabase((database) => {
    const existing = database.priceAlerts.filter((item) => item.userId === user.id && item.active);
    if (existing.length >= 30) throw new Error("You can follow up to 30 currencies.");
    const next = { id: newUserId(), userId: user.id, itemId, name, league, condition, targetPrice, active: true, lastMatched: false };
    database.priceAlerts.push(next);
    return next;
  }).catch((error: unknown) => error instanceof Error ? error : new Error("Could not save the alert."));
  if (alert instanceof Error) return NextResponse.json({ error: alert.message }, { status: 400 });
  return NextResponse.json({ alert }, { status: 201 });
}

export async function DELETE(request: Request) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Sign in to manage price alerts." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Choose an alert to remove." }, { status: 400 });
  const removed = await updateDatabase((database) => {
    const before = database.priceAlerts.length;
    database.priceAlerts = database.priceAlerts.filter((alert) => alert.id !== id || alert.userId !== user.id);
    return before !== database.priceAlerts.length;
  });
  return NextResponse.json({ removed });
}
