"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, ExternalLink, Search, Trash2 } from "lucide-react";
import { Button, Card } from "./ui";

type Quote = { id: string; name: string; lowPerDivine: number | null; highPerDivine: number | null };
type Snapshot = { league: string; snapshotAt: string; divineQuotes: Quote[] };
type PriceAlert = { id: string; itemId: string; name: string; condition: "DROPS_BELOW" | "RISES_ABOVE"; targetPrice: number; league: string };
type MemberNotification = { id: string; title: string; body: string; createdAt: string };
type AlertResponse = { alerts: PriceAlert[]; notifications: MemberNotification[]; error?: string };

async function checkSnapshot(snapshot: Snapshot) {
  const response = await fetch("/api/community/alerts/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ league: snapshot.league, snapshotAt: snapshot.snapshotAt, quotes: snapshot.divineQuotes }),
  });
  if (!response.ok) return [] as MemberNotification[];
  const result = await response.json() as { notifications?: MemberNotification[] };
  return result.notifications ?? [];
}

export function CurrencyAlerts({ league, snapshotAt, divineQuotes }: Snapshot) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [notifications, setNotifications] = useState<MemberNotification[]>([]);
  const [selectedId, setSelectedId] = useState("exalted");
  const [condition, setCondition] = useState<PriceAlert["condition"]>("DROPS_BELOW");
  const [target, setTarget] = useState("200");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [permission, setPermission] = useState("default");
  const [snapshotKey, setSnapshotKey] = useState("");
  const availableQuotes = useMemo(() => divineQuotes.filter((quote) => quote.id !== "divine" && quote.lowPerDivine !== null && quote.highPerDivine !== null), [divineQuotes]);
  const selected = availableQuotes.find((quote) => quote.id === selectedId) ?? availableQuotes[0];

  const loadAlerts = async () => {
    const response = await fetch("/api/community/alerts", { cache: "no-store" });
    if (!response.ok) return;
    const body = await response.json() as AlertResponse;
    setAlerts(body.alerts ?? []);
    setNotifications(body.notifications ?? []);
  };

  useEffect(() => {
    let active = true;
    void fetch("/api/community/auth", { cache: "no-store" }).then((response) => response.json()).then(async (body: { user?: unknown }) => {
      if (!active) return;
      const member = Boolean(body.user);
      setSignedIn(member);
      if (member) await loadAlerts();
    }).catch(() => { if (active) setSignedIn(false); });
    if ("Notification" in window) setPermission(Notification.permission);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!signedIn || !league || !snapshotAt || snapshotKey === league + snapshotAt) return;
    setSnapshotKey(league + snapshotAt);
    void checkSnapshot({ league, snapshotAt, divineQuotes }).then((created) => {
      if (!created.length) return;
      setNotifications((current) => [...created, ...current].slice(0, 12));
      if ("Notification" in window && Notification.permission === "granted") {
        for (const item of created) new Notification(item.title, { body: item.body, tag: item.id });
      }
      void loadAlerts();
    });
  }, [league, snapshotAt, divineQuotes, signedIn, snapshotKey]);

  useEffect(() => {
    if (!signedIn || !league) return;
    const interval = window.setInterval(() => {
      void fetch("/api/economy?league=" + encodeURIComponent(league), { cache: "no-store" })
        .then((response) => response.ok ? response.json() as Promise<{ league: string; snapshotAt: string; divineQuotes: Quote[] }> : null)
        .then((next) => next ? checkSnapshot(next).then((created) => {
          if (!created.length) return;
          setNotifications((current) => [...created, ...current].slice(0, 12));
          if ("Notification" in window && Notification.permission === "granted") for (const item of created) new Notification(item.title, { body: item.body, tag: item.id });
          void loadAlerts();
        }) : undefined)
        .catch(() => undefined);
    }, 5 * 60_000);
    return () => window.clearInterval(interval);
  }, [signedIn, league]);

  const addAlert = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    const value = Number(target);
    if (!Number.isFinite(value) || value <= 0) { setMessage("Enter a positive target amount."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/community/alerts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId: selected.id, name: selected.name, league, condition, targetPrice: value }) });
      const body = await response.json() as { alert?: PriceAlert; error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not save the alert.");
      setAlerts((current) => [...current, body.alert!]);
      setMessage("Currency followed. We’ll check it against new GGG exchange snapshots.");
      if (snapshotAt) void checkSnapshot({ league, snapshotAt, divineQuotes }).then((created) => { if (created.length) { setNotifications((current) => [...created, ...current].slice(0, 12)); if ("Notification" in window && Notification.permission === "granted") for (const item of created) new Notification(item.title, { body: item.body, tag: item.id }); } });
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save the alert."); }
    finally { setBusy(false); }
  };

  const removeAlert = async (id: string) => {
    const response = await fetch("/api/community/alerts?id=" + encodeURIComponent(id), { method: "DELETE" });
    if (response.ok) setAlerts((current) => current.filter((alert) => alert.id !== id));
  };

  const enableNotifications = async () => {
    if (!("Notification" in window)) { setMessage("This browser does not support desktop notifications."); return; }
    const result = await Notification.requestPermission();
    setPermission(result);
    setMessage(result === "granted" ? "Browser notifications enabled while the site is open." : "Browser notifications were not enabled; alerts remain in your Community inbox.");
  };

  return <Card className="p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><div className="section-kicker">Member watchlist</div><h2 className="mt-1 text-lg font-semibold text-zinc-100">Currency price alerts</h2><p className="mt-2 max-w-xl text-xs leading-5 text-zinc-500">Follow a Divine exchange rate. We check each new official hourly snapshot and save threshold notifications to your account.</p></div>
      {signedIn && <Button onClick={() => void enableNotifications()} kind="quiet"><BellRing size={14}/>{permission === "granted" ? "Browser alerts on" : "Enable browser alerts"}</Button>}
    </div>
    {signedIn === false && <div className="mt-4 rounded-lg border border-white/[.07] bg-white/[.025] p-4 text-xs text-zinc-400">Sign in to follow currencies and save alerts. <Link href="/community" className="ml-1 font-medium text-teal-200 hover:text-teal-100">Open Community ↗</Link></div>}
    {signedIn && <>
      <form onSubmit={(event) => void addAlert(event)} className="mt-5 grid gap-3 rounded-xl border border-white/[.07] bg-black/15 p-3 sm:grid-cols-[minmax(150px,1.1fr)_minmax(130px,1fr)_100px_auto] sm:items-end">
        <label className="text-[10px] text-zinc-500">Follow<select value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)} className="mt-1 w-full rounded-lg border border-white/[.09] bg-[#111416] px-3 py-2.5 text-xs text-zinc-200">{availableQuotes.map((quote) => <option key={quote.id} value={quote.id}>{quote.name}</option>)}</select></label>
        <label className="text-[10px] text-zinc-500">Alert when 1 Divine<select value={condition} onChange={(event) => setCondition(event.target.value as PriceAlert["condition"])} className="mt-1 w-full rounded-lg border border-white/[.09] bg-[#111416] px-3 py-2.5 text-xs text-zinc-200"><option value="DROPS_BELOW">drops below</option><option value="RISES_ABOVE">rises above</option></select></label>
        <label className="text-[10px] text-zinc-500">{selected?.name ?? "Currency"}<input type="number" min="0.0001" step="any" value={target} onChange={(event) => setTarget(event.target.value)} className="mt-1 w-full rounded-lg border border-white/[.09] bg-[#111416] px-3 py-2.5 text-xs text-zinc-200"/></label>
        <Button type="submit" kind="primary" disabled={busy || !selected}><Bell size={14}/>{busy ? "Saving…" : "Follow currency"}</Button>
      </form>
      {message && <p className="mt-3 text-xs text-teal-200">{message}</p>}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section><div className="mb-2 text-[10px] font-semibold uppercase tracking-[.14em] text-zinc-500">Following · {alerts.length}</div>{alerts.length ? <div className="space-y-2">{alerts.map((alert) => <div key={alert.id} className="flex items-center gap-3 rounded-lg border border-white/[.06] px-3 py-2.5"><span className="h-1.5 w-1.5 rounded-full bg-teal-300"/><div className="min-w-0 flex-1 text-xs text-zinc-300"><span className="font-medium text-zinc-100">{alert.name}</span> · 1 Divine {alert.condition === "DROPS_BELOW" ? "below" : "above"} <span className="mono">{alert.targetPrice}</span><span className="ml-1 text-zinc-600">· {alert.league}</span></div><button onClick={() => void removeAlert(alert.id)} aria-label={`Stop following ${alert.name}`} className="text-zinc-600 hover:text-rose-300"><Trash2 size={14}/></button></div>)}</div> : <p className="rounded-lg border border-dashed border-white/[.08] px-3 py-4 text-xs text-zinc-600">No currencies followed yet.</p>}</section>
        <section><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.14em] text-zinc-500"><Bell size={12}/>Recent notifications</div>{notifications.length ? <div className="space-y-2">{notifications.slice(0, 4).map((item) => <div key={item.id} className="rounded-lg border border-teal-300/[.1] bg-teal-300/[.035] px-3 py-2.5"><div className="text-xs font-medium text-zinc-200">{item.title}</div><p className="mt-1 text-[10px] leading-4 text-zinc-500">{item.body}</p></div>)}</div> : <p className="rounded-lg border border-dashed border-white/[.08] px-3 py-4 text-xs text-zinc-600">New threshold matches will appear here.</p>}</section>
      </div>
    </>}
    <p className="mt-4 text-[10px] leading-5 text-zinc-600">Desktop alerts can appear while the Economy page is open. Account notifications are stored and checked again when you return to Economy. Rates use the midpoint of GGG’s hourly low/high completed-trade range.</p>
  </Card>;
}

interface UniqueItem { itemId?: string; name: string; baseType?: string; category?: string; primaryValue?: number; listingCount?: number; icon?: string; variant?: string; corrupted?: boolean; }
interface UniqueReply { source: string; league: string; referenceCurrency: string; items: UniqueItem[]; error?: string; }
const categoryNames: Record<string, string> = { UniqueWeapons: "Weapon", UniqueArmours: "Armour", UniqueAccessories: "Accessory", UniqueFlasks: "Flask", UniqueCharms: "Charm", UniqueJewels: "Jewel", UniqueSanctumRelics: "Relic", UniqueTablets: "Tablet" };

export function UniquePriceLookup({ league }: { league: string }) {
  const [data, setData] = useState<UniqueReply | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setData(null);
    void fetch("/api/economy/items?league=" + encodeURIComponent(league), { cache: "no-store" }).then(async (response) => {
      const body = await response.json() as UniqueReply;
      if (!response.ok) throw new Error(body.error ?? "Unique estimates are unavailable.");
      if (active) setData(body);
    }).catch((loadError) => { if (active) setError(loadError instanceof Error ? loadError.message : "Unique estimates are unavailable."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [league]);
  const matches = useMemo(() => (data?.items ?? []).filter((item) => `${item.name} ${item.baseType ?? ""} ${item.variant ?? ""}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => (b.listingCount ?? 0) - (a.listingCount ?? 0) || (b.primaryValue ?? 0) - (a.primaryValue ?? 0)).slice(0, 18), [data, search]);
  return <section className="mt-8">
    <div className="section-title-row"><div><div className="section-kicker">Unique price lookup</div><h2>Is this drop worth anything?</h2></div><span className="section-note">Estimated listings · {league || "current league"}</span></div>
    <p className="mb-4 max-w-3xl text-xs leading-5 text-zinc-500">Search popular unique weapons, armour, accessories, charms, jewels, relics, and tablets. Prices are poe.ninja estimates based on official trade listings; rolls and demand can change the value of an individual item.</p>
    <label className="mb-4 flex max-w-lg items-center gap-2 rounded-lg border border-white/[.08] bg-white/[.025] px-3 py-2.5 text-zinc-500"><Search size={14}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a unique name…" className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder:text-zinc-600"/></label>
    {error && <Card className="p-4 text-xs text-amber-200">{error}</Card>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{matches.map((item, index) => <Card key={`${item.itemId ?? item.name}-${item.variant ?? index}`} className="p-3.5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/[.06] bg-black/20">{item.icon ? <img src={item.icon} alt="" loading="lazy" className="h-9 w-9 object-contain"/> : <span className="text-xs text-amber-200">✦</span>}</span><div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold text-zinc-100">{item.name}</div><div className="mt-1 truncate text-[10px] text-zinc-500">{categoryNames[item.category ?? ""] ?? item.baseType ?? "Unique"}{item.variant ? ` · ${item.variant}` : ""}{item.corrupted ? " · Corrupted" : ""}</div></div></div><div className="mt-3 flex items-end justify-between border-t border-white/[.06] pt-3"><div><div className="text-[9px] uppercase tracking-wider text-zinc-600">Estimated value</div><div className="mt-1 text-sm font-semibold text-amber-200">{Number.isFinite(item.primaryValue) ? new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(item.primaryValue!) : "—"} <span className="text-[10px] font-normal text-zinc-500">{data?.referenceCurrency ?? "reference currency"}</span></div></div><div className="text-right text-[9px] text-zinc-600">{item.listingCount ?? 0} listings</div></div></Card>)}
      {loading && <Card className="p-4 text-xs text-zinc-500">Loading unique price estimates…</Card>}
      {!loading && !error && data && !matches.length && <Card className="p-4 text-xs text-zinc-500">No matching unique found. Check the spelling or search its base name.</Card>}
    </div>
    {data && <p className="mt-3 text-[10px] text-zinc-600">Source: {data.source}. poe.ninja says PoE2 economy data refreshes about hourly. <a href="https://poe.ninja/docs/api" target="_blank" rel="noreferrer" className="text-teal-200 hover:text-teal-100">API details ↗</a></p>}
  </section>;
}

const farmingEstimates = [
  { name: "Budget Breach Catalyst Farming", encounter: "Breach · easy", return: "~30 div / hour", cost: "~1 chaos setup" },
  { name: "Grand Expedition Remnant Rush", encounter: "Expedition · hard", return: "~59 div / hour", cost: "~1 chaos setup" },
  { name: "Omen of Light Abyss Farming", encounter: "Abyss · easy", return: "~19 div / hour", cost: "~3 chaos setup" },
];

export function FarmStrategyPanel() {
  return <section className="mt-8">
    <div className="section-title-row"><div><div className="section-kicker">Atlas & farm estimates</div><h2>What players are farming</h2></div><span className="section-note">Community guide · 4 Dec 2026</span></div>
    <p className="mb-4 max-w-3xl text-xs leading-5 text-zinc-500">These are reported estimates, not a guaranteed return. Setup, build clear speed, loot pricing, and lucky drops can shift the result sharply.</p>
    <div className="grid gap-3 lg:grid-cols-3">{farmingEstimates.map((item) => <Card key={item.name} className="p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-zinc-100">{item.name}</h3><p className="mt-1 text-[10px] text-zinc-500">{item.encounter}</p></div><span className="rounded-full border border-teal-300/10 bg-teal-300/[.06] px-2 py-1 text-[9px] text-teal-200">Estimate</span></div><div className="mt-4 flex items-end justify-between border-t border-white/[.06] pt-3"><div><div className="text-[9px] text-zinc-600">Reported return</div><div className="mt-1 text-sm font-semibold text-amber-200">{item.return}</div></div><div className="text-right"><div className="text-[9px] text-zinc-600">Entry setup</div><div className="mt-1 text-[10px] text-zinc-400">{item.cost}</div></div></div></Card>)}</div>
    <a href="https://farmofexile.com/poe2/news/what-to-farm-in-path-of-exile-2" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-teal-200 hover:text-teal-100">Read setup and assumptions <ExternalLink size={11}/></a>
  </section>;
}
