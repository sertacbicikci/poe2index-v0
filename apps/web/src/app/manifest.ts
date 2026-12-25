import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Path of Exile 2 Companion", short_name: "PoE2 Companion", description: "Popular builds and currency exchange rates for Path of Exile 2.", start_url: "/", display: "standalone", background_color: "#09090b", theme_color: "#09090b", icons: [] };
}
