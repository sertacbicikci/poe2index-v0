import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "./generated.css";
import "./hub.css";
import "./theme.css";
import "./market.css";
import "./analytics.css";
export const metadata: Metadata = { title: "PoE2Index · Path of Exile 2 Economy", description: "Track Path of Exile 2 currency exchange rates, unique item prices, market trends and your Road to Mirror.", icons: { icon: "/images/sigil.svg" } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="impact-site-verification" {...{ value: "2367102a-1e45-4ce1-88e7-e6b61ecb7497" }} />
      </head>
      <body><AppShell>{children}</AppShell></body>
    </html>
  );
}
