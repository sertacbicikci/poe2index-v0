import type { MetadataRoute } from "next";
import { builds } from "@poe2/core";
import { origin } from "@/lib/seo";
import { getDatabase } from "@/lib/community-store";
import { starters, closed } from "@/lib/forum";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const threads = await getDatabase().then(db => db.threads ?? starters()).catch(() => starters());
  const paths = [
    "/", "/market", "/market?view=uniques", "/market?view=farming", "/movers", "/mirror", "/builds", "/forum",
    ...builds.map(b => "/builds/" + b.id),
    ...threads.filter(t => !closed(t, Date.now())).map(t => "/forum/" + t.id),
  ];
  return paths.map(path => ({ url: origin + path }));
}
