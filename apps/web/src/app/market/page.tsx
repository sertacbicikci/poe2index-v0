import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { MarketPage } from "@/components/exchange";

type Params = { view?: string; currency?: string; search?: string };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const view = typeof params.view === "string" ? params.view : "";
  if (view === "farming") permanentRedirect("/farming");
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
          <Link className="gold" prefetch={false} href="/prices">All items &amp; currency pairs →</Link>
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
      "/farming",
      "PoE 2 Farming Guide – What Should I Farm Today?",
      "Find Path of Exile 2 farming strategies by map tier, build strength and additional spending.",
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
