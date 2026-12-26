import Link from "next/link";
import { MarketPage } from "@/components/exchange";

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
      {(view === "" || view === "uniques") && (
        <div
          className="wrap"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 18,
            paddingBlock: 24,
          }}
        >
          {(view === "uniques"
            ? ["Headhunter", "Indigon", "Astramentis"]
            : ["Divine to Exalted", "Mirror to Divine", "Divine to Chaos"]
          ).map((n) => (
            <Link
              className="gold"
              prefetch={false}
              key={n}
              href={
                (view === "uniques" ? "/unique/" : "/currency/") +
                n.toLowerCase().replaceAll(" ", "-")
              }
            >
              {n} ↗
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

import { seo } from "@/lib/seo";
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
    "PoE 2 Currency Exchange – Divine to Exalted Orb",
    "Convert Divine Orbs, Exalted Orbs and other Path of Exile 2 currencies. Compare league exchange rates and check recent price movements.",
  );
}
