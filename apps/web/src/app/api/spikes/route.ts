import {
  getDatabase,
  getSessionUser,
  hasSessionSecret,
  updateDatabase,
  allowsSameOriginMutation,
  allowAttempt,
} from "@/lib/community-store";
import { tags, choices, type Signal, type Snapshot } from "@/lib/spikes";
export const dynamic = "force-dynamic";
const recent = (s: Signal) => Date.now() - s.at < 86400000;
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const user = await getSessionUser(req);
  const active = ((await getDatabase()).signals ?? []).filter(
    (s) => recent(s) && s.league === p.get("league"),
  );
  const counts: Record<string, number> = {};
  for (const s of active)
    if (s.kind === "note") counts[s.key] = (counts[s.key] ?? 0) + 1;
  const selected = active.filter((s) => s.key === p.get("key"));
  const votes = selected.filter((s) => s.kind === "vote");
  return Response.json(
    {
      ready: hasSessionSecret(),
      member: !!user,
      counts,
      notes: selected
        .filter((s) => s.kind === "note")
        .map(({ label, text, at }) => ({ label, text, at })),
      votes: choices.map((c) => votes.filter((v) => v.label === c).length),
      mine: votes.find((v) => v.user === user?.id)?.label ?? "",
    } satisfies Snapshot,
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function POST(req: Request) {
  if (!allowsSameOriginMutation(req)) return fail("Invalid origin", 403);
  const user = await getSessionUser(req);
  if (!user) return fail("Sign in to contribute.", 401);
  if (!allowAttempt("spikes:" + user.id, 20))
    return fail("Please wait before trying again.", 429);
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") return fail("Invalid request.");
  const { key, league, kind, label } = data;
  const text =
    kind === "note" && typeof data.text === "string"
      ? data.text.replace(/\s+/g, " ").trim()
      : "";
  if (
    typeof key !== "string" ||
    !/^Unique(Weapons|Armours|Accessories|Flasks|Charms|Jewels|SanctumRelics|Tablets)-\d{1,10}$/.test(
      key,
    ) ||
    typeof league !== "string" ||
    !league.trim() ||
    league.length > 100
  )
    return fail("Unknown item.");
  if (kind === "note") {
    if (
      !tags.includes(label) ||
      text.length < 5 ||
      text.length > 140 ||
      /https?:|www\.|[\w-]+\.[a-z]{2,}\b|@/i.test(text)
    )
      return fail("Use 5–140 characters. No links or usernames.");
  } else if (kind !== "vote" || !choices.includes(label))
    return fail("Invalid vote.");
  const ok = await updateDatabase((db) => {
    const active = (db.signals ?? []).filter(recent);
    const own = active.filter((s) => s.user === user.id);
    const same = (s: Signal) =>
      s.user === user.id &&
      s.league === league &&
      s.key === key &&
      s.kind === kind;
    if (
      kind === "note" &&
      (own.filter((s) => s.kind === "note").length >= 10 ||
        own.some((s) => s.kind === "note" && !same(s) && s.text === text))
    )
      return false;
    if (!own.some(same) && own.length >= 100) return false;
    const remove =
      kind === "vote" && own.some((s) => same(s) && s.label === label);
    db.signals = active.filter((s) => !same(s));
    if (!remove)
      db.signals.unshift({
        key,
        league,
        user: user.id,
        kind,
        label,
        text,
        at: Date.now(),
      });
    return true;
  });
  return ok
    ? Response.json({ ok })
    : fail("Duplicate note or daily limit reached.", 429);
}
