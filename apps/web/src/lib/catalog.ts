import { cache } from "react";
import { unstable_cache } from "next/cache";
import { GET } from "@/app/api/economy/items/route";
import type { Item, Rate } from "@/components/prices";
import { slug } from "./slug";

const read = unstable_cache(
  async () => {
    const response = await GET(
      new Request("https://www.poe2index.com/api/economy/items"),
    );
    if (!response.ok) throw Error("Market data unavailable");
    const feed = (await response.json()) as {
      league: string;
      items: Item[];
      currencies: Rate[];
      partial: boolean;
    };
    return feed;
  },
  ["public-catalog-v1"],
  { revalidate: 300 },
);
export const catalog = cache(async () => {
  const feed = await read();
  const groups = new Map<string, Item[]>();
  for (const i of feed.items) {
    const key = slug(i.name);
    if (key && Number.isFinite(i.price) && i.price > 0) groups.set(key, [...(groups.get(key) ?? []), i]);
  }
  const labels: Record<string, string> = {
    exalted: "Exalted Orb",
    chaos: "Chaos Orb",
    mirror: "Mirror of Kalandra",
    regal: "Regal Orb",
    alch: "Orb of Alchemy",
    annul: "Orb of Annulment",
    chance: "Orb of Chance",
    "perfect-exalted-orb": "Perfect Exalted Orb",
    "greater-exalted-orb": "Greater Exalted Orb",
    "perfect-jewellers-orb": "Perfect Jeweller’s Orb",
    "hinekoras-lock": "Hinekora’s Lock",
    "fracturing-orb": "Fracturing Orb",
  };
  const pairs = feed.currencies
    .filter((r) => Number.isFinite(r.price) && r.price > 0 && Object.hasOwn(labels, r.id))
    .map((r) => {
      const reverse = [
        "mirror",
        "hinekoras-lock",
        "fracturing-orb",
        "perfect-jewellers-orb",
      ].includes(r.id);
      const name = labels[r.id]!;
      return {
        key: reverse ? r.id + "-to-divine" : "divine-to-" + r.id,
        from: reverse ? name : "Divine Orb",
        to: reverse ? "Divine Orb" : name,
        rate: reverse ? r.price : 1 / r.price,
        reverse,
        r,
      };
    })
    .filter((p) => Number.isFinite(p.rate) && p.rate > 0);
  return { ...feed, groups, pairs };
});
