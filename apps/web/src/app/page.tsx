import Link from "next/link";
import { seo } from "@/lib/seo";
import { MarketDashboard } from "@/components/dashboard";
export default function Page(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({
  "@context":"https://schema.org", "@type":"WebSite", name:"PoE2Index", url:"https://www.poe2index.com/"
})}}/><MarketDashboard view="overview"/><nav className="wrap" aria-label="Economy tools" style={{ display: "flex", flexWrap: "wrap", gap: 16, paddingBlock: 16 }}><Link className="gold" prefetch={false} href="/market">Currency exchange rates</Link><Link className="gold" prefetch={false} href="/market?view=uniques">Unique item prices</Link><Link className="gold" prefetch={false} href="/movers">Market movers</Link></nav></>;}

export const metadata = seo("/", "PoE 2 Economy – Currency Exchange & Unique Item Prices", "Compare Path of Exile 2 currency exchange rates, track Divine Orb and Mirror prices, and spot the biggest daily moves in unique items.");
