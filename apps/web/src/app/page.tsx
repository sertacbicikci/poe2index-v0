import { seo } from "@/lib/seo";
import { MarketDashboard } from "@/components/dashboard";
export default function Page(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({
  "@context":"https://schema.org", "@type":"WebSite", name:"PoE2Index", url:"https://www.poe2index.com/"
})}}/><MarketDashboard view="overview"/></>;}

export const metadata = seo("/", "PoE 2 Economy – Currency Exchange & Unique Item Prices", "Compare Path of Exile 2 currency exchange rates, track Divine Orb and Mirror prices, and spot the biggest daily moves in unique items.");
