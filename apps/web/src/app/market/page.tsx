import { Suspense } from "react";
import { catalog } from "@/lib/catalog";
import { seo } from "@/lib/seo";
import { MarketPage } from "@/components/exchange";

const uniqueCategories: Record<string, string> = {
  UniqueWeapons: "Weapons",
  UniqueArmours: "Armour",
  UniqueAccessories: "Accessories",
  UniqueFlasks: "Flasks",
  UniqueCharms: "Charms",
  UniqueJewels: "Jewels",
  UniqueSanctumRelics: "Sanctum relics",
  UniqueTablets: "Tablets",
};
const fmt = (n: number) => n.toLocaleString("en-US", { maximumSignificantDigits: 5 });

// Render links from the same real catalog used by the detail routes and sitemap.
// Native disclosures keep the directory compact without hiding the links from HTML.
// A temporary market outage must not take the interactive market page down.
async function PriceDirectory({ unique }: { unique: boolean }) {
  const c = await catalog().catch(() => null);
  if (!c) return null;
  if (!unique && !c.pairs.length) return null;
  if (unique && !c.groups.size) return null;
  const categoryGroups = new Map<string, { key: string; name: string; price: number }[]>();
  if (unique) {
    for (const [key, rows] of c.groups) {
      const item = rows[0];
      if (!item) continue;
      const category = uniqueCategories[item.type] ?? item.type;
      const list = categoryGroups.get(category) ?? [];
      list.push({ key, name: item.name, price: item.price });
      categoryGroups.set(category, list);
    }
  }
  return (
    <div className="wrap" style={{ paddingBlock: 24 }}>
      <section className="panel" aria-label={unique ? "Unique item price directory" : "Currency exchange rate directory"} style={{ padding: 20 }}>
        <h2>{unique ? "Browse unique item prices" : "Currency exchange rates"}</h2>
        <p className="note">{c.league} · {unique ? "Listing estimates in Divine Orbs by item type. Select an item for its price history." : "Select a currency pair for its rate history and converter."}{c.partial && " Some market data is currently unavailable."}</p>
        {unique ? Array.from(categoryGroups).sort(([a], [b]) => a.localeCompare(b)).map(([category, rows]) => (
          <details key={category} style={{ paddingBlock: 10, borderBottom: "1px solid rgba(255,255,255,.08)" }}>
            <summary style={{ cursor: "pointer" }}>{category} · {rows.length}</summary>
            <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "10px 20px", padding: "12px 0 0", listStyle: "none" }}>
              {rows.sort((a, b) => a.name.localeCompare(b.name)).map(({ key, name, price }) => (
                <li key={key} style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <a className="gold" href={"/unique/" + key}>{name}</a>
                  <span className="note"> · {fmt(price)} Div</span>
                </li>
              ))}
            </ul>
          </details>
        )) : (
          <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", gap: "12px 20px", padding: 0, listStyle: "none" }}>
            {c.pairs.map((p) => (
              <li key={p.key}>
                <a className="gold" href={"/currency/" + p.key}>{p.from} to {p.to}</a>
                <div className="note">1 {p.from} = {fmt(p.rate)} {p.to}</div>
              </li>
            ))}
          </ul>
        )}
        <p className="note">Source: poe.ninja · Estimates, not guaranteed trade prices.</p>
      </section>
    </div>
  );
}

type Params = { view?: string; currency?: string; search?: string };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const view = typeof params.view === "string" ? params.view : "";
  const target = typeof params.currency === "string" ? params.currency : "";
  const search = typeof params.search === "string" ? params.search : "";
  return (
    <>
      <MarketPage view={view} initialTarget={target} initialQuery={search} />
      {(view === "" || view === "uniques") && !search && !target && (
        <Suspense fallback={null}>
          <PriceDirectory unique={view === "uniques"} />
        </Suspense>
      )}
    </>
  );
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { view } = await searchParams;
  if (view === "uniques")
    return seo(
      "/market?view=uniques",
      "PoE 2 Unique Item Prices & Price History",
      "Look up Path of Exile 2 unique weapons, armour and accessories. Compare estimated Divine Orb prices and review recent trends.",
    );
  if (view === "farming")
    return seo(
      "/market?view=farming",
      "PoE 2 Atlas Farming Strategies",
      "Explore Path of Exile 2 Atlas farming routes and compare strategies for earning currency in endgame maps.",
    );
  if (view === "alerts")
    return seo(
      "/market?view=alerts",
      "PoE 2 Price Alerts",
      "Manage your Path of Exile 2 currency price alerts.",
      false,
    );
  return seo(
    "/market",
    "PoE 2 Currency Exchange Rates & Converter",
    "Convert Divine Orbs, Exalted Orbs and other Path of Exile 2 currencies. Compare league exchange rates and check recent price movements.",
  );
}
