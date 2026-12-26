import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "./generated.css";
import "./hub.css";
import "./theme.css";
import "./market.css";
import "./analytics.css";
export const metadata: Metadata = { title: "PoE2Index · Path of Exile 2 Economy", description: "Track Path of Exile 2 currency exchange rates, unique item prices, market trends and your Road to Mirror.", icons: { icon: "/images/sigil.svg" } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppShell>{children}</AppShell></body></html>;
}
