import Link from "next/link";
import { catalog } from "@/lib/catalog";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "/prices",
  "PoE 2 Price Index – Unique Items & Currency Pairs",
  "Find Path of Exile 2 uniques by category and name. Open an item to compare variants and price history, or choose a currency pair to convert amounts.",
);

// Read the same cached league snapshot as detail pages, even on a cold deploy.
export const revalidate = 0;

const categories: Record<string, string> = {
  UniqueWeapons: "Weapons",
  UniqueArmours: "Armour",
  UniqueAccessories: "Accessories",
  UniqueFlasks: "Flasks",
  UniqueCharms: "Charms",
  UniqueJewels: "Jewels",
  UniqueSanctumRelics: "Relics",
  UniqueTablets: "Tablets",
};

export default async function PriceIndex() {
  const { groups, pairs, league, partial } = await catalog();
  const sections = new Map<string, { key: string; name: string }[]>();
  for (const [key, rows] of groups) {
    const item = rows[0];
    if (!item) continue;
    const category = categories[item.type] ?? "Other";
    if (!sections.has(category)) sections.set(category, []);
    sections.get(category)!.push({ key, name: item.name });
  }
  const columns = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,245px),1fr))", gap: 12, paddingBlock: 16 };
  return (
    <div className="wrap inner-page" style={{ paddingBlock: 32 }}>
      <div className="kicker">{league}</div>
      <h1>PoE 2 price index</h1>
      <p>Choose a pair to convert currencies or browse uniques by category. Item pages show listing estimates and available price history.</p>
      {partial && <p>Some categories are temporarily unavailable.</p>}
      <h2 style={{ marginTop: 24 }}>Currency pairs</h2>
      <nav aria-label="Currency pairs" style={columns}>
        {pairs.map(({ key, from, to }) => (
          <a className="gold" key={key} href={"/currency/" + key}>{from} → {to}</a>
        ))}
      </nav>
      <h2 style={{ marginBlock: 16 }}>Unique items</h2>
      {Array.from(sections).sort(([a], [b]) => a.localeCompare(b, "en")).map(([category, items]) => (
        <details className="panel" key={category} style={{ padding: 16, marginBottom: 10 }}>
          <summary style={{ cursor: "pointer" }}>{category} ({items.length})</summary>
          <div style={columns}>
            {items.sort((a, b) => a.name.localeCompare(b.name, "en")).map(({key, name}) => (
              <a className="gold" key={key} href={"/unique/" + key}>{name}</a>
            ))}
          </div>
        </details>
      ))}
      <Link href="/market?view=uniques" className="gold">Compare unique prices →</Link>
    </div>
  );
}
