import { seo } from "@/lib/seo";
import { MarketDashboard } from "@/components/dashboard";
export default function Page(){return <MarketDashboard view="movers"/>;}

export const metadata = seo("/movers", "PoE 2 Market Movers – Top Gainers & Price Drops", "Find rising and falling Path of Exile 2 uniques. Compare price changes by period, search for an item and filter the market by equipment category.");
