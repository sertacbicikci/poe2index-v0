import type { MetadataRoute } from "next";
import { origin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/forum/post"] },
    sitemap: origin + "/sitemap.xml",
  };
}
