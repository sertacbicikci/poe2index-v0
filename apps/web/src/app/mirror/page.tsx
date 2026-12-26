import { seo } from "@/lib/seo";
import { MarketDashboard } from "@/components/dashboard";
export default function Page(){return <MarketDashboard view="mirror"/>;}

export const metadata = seo("/mirror", "Road to Mirror – PoE 2 Currency Calculator", "Track your progress toward a Mirror of Kalandra in Path of Exile 2. Enter your currency balances to see their Divine Orb value and how much you still need.");
