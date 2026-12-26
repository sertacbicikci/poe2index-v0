import type { Metadata } from "next";

export const origin = "https://www.poe2index.com";
export function seo(path: string, heading: string, description: string, index = true): Metadata {
  const title = heading + " | PoE2Index";
  const url = origin + path;
  const images = [origin + "/images/wraeclast-dusk.png"];
  return {
    title, description, alternates: { canonical: url },
    robots: { index, follow: true },
    openGraph: { title, description, url, type: "website", siteName: "PoE2Index", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
