import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "PoE2Index", short_name: "PoE2Index", description: "Path of Exile 2 currency exchange rates, unique prices and market trends.", start_url: "/", display: "standalone", background_color: "#09090b", theme_color: "#09090b", icons: [{ src: "/images/sigil.svg", sizes: "any", type: "image/svg+xml" }] };
}
