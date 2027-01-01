import { catalog } from "@/lib/catalog";
import type { MetadataRoute } from "next";
import { builds } from "@poe2/core";
import { origin } from "@/lib/seo";
import { getDatabase } from "@/lib/community-store";
import { starters, closed } from "@/lib/forum";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const threads = await getDatabase()
    .then((db) => db.threads ?? starters())
    .catch(() => starters());
  const paths = [
    ...(await catalog()
      .then((c) => [
        ...Array.from(c.groups.keys(), (k) => "/unique/" + k),
        ...c.pairs.map((p) => "/currency/" + p.key),
      ])
      .catch(() => [])),
    "/",
    "/prices",
    "/market",
    "/market?view=uniques",
    "/farming",
    "/movers",
    "/mirror",
    "/builds",
    "/forum",
    ...builds.map((b) => "/builds/" + b.id),
    ...threads
      .filter((t) => !closed(t, Date.now()))
      .map((t) => "/forum/" + t.id),
  ];
  return Array.from(new Set(paths)).map((path) => ({ url: origin + path }));
}
