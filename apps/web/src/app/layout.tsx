import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "./generated.css";
import "./hub.css";
import "./theme.css";
import "./market.css";
export const metadata: Metadata = { title: "ExileHub · Path of Exile 2 Companion Hub", description: "Popular builds and official currency exchange prices for Path of Exile 2.", icons: { icon: "/images/sigil.svg" } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppShell>{children}</AppShell></body></html>;
}
