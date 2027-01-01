import { notFound } from "next/navigation";
import { builds } from "@poe2/core";
import Link from "next/link";
import { seo, origin } from "@/lib/seo";
import { BuildGuide, type Stage } from "@/components/guide/build-guide";
import allocations from "@/components/guide/allocations.json";
import plans from "@/components/guide/stages.json";
import "./guide.css";

type Props = { params: Promise<{ id: string }> };
async function findBuild({ params }: Props) {
  const { id } = await params;
  return builds.find((b) => b.id === id) ?? notFound();
}
const searchCopy: Record<string, [string, string]> = {
  "fubgun-lightning-arrow-endgame": [
    "Fubgun Lightning Arrow Deadeye – PoE 2 Endgame",
    "Compare Fubgun’s Lightning Arrow Deadeye setups from early maps to Uber. Check bow and quiver upgrades, Lightning Rod links and passive trees by stage.",
  ],
  "fubgun-lightning-arrow-leveling": [
    "Fubgun Lightning Arrow Leveling Guide – PoE 2",
    "Level a Ranger or Huntress with Lightning Arrow. Follow gear, skill gems and passive priorities from level 1 through the campaign, then switch to early maps.",
  ],
  "deadrabb1t-ed-contagion-lich": [
    "PoE 2 ED Contagion Lich – Leveling & Early Maps",
    "Level an Essence Drain and Contagion Witch with DeadRabb1t’s Lich build. Compare skill links and gear by act, then plan the switch to low life.",
  ],
  "deadrabb1t-ed-contagion-infernalist": [
    "PoE 2 ED Contagion Infernalist – Build Guide",
    "Follow DeadRabb1t’s Infernalist from Act 1 to endgame. Check Essence Drain and Contagion links, chaos damage upgrades and defensive gear by stage.",
  ],
  "ronarray-cyclone-master-at-arms": [
    "PoE 2 Cyclone Duelist – Master at Arms Guide",
    "Follow Ronarray’s Cyclone and Charged Slash setups from level 1 to maps. Compare swords, support gems, passive trees and gear upgrades for each stage.",
  ],
};

export async function generateMetadata(props: Props) {
  const b = await findBuild(props);
  const [title, description] = searchCopy[b.id] ?? [
    b.name + " – PoE 2",
    b.summary.length <= 160 ? b.summary : b.summary.slice(0, 156).replace(/\s+\S*$/, "") + "…",
  ];
  return seo("/builds/" + b.id, title, description);
}
export default async function Page(props: Props) {
  const build = await findBuild(props);
  const stages: Stage[] | undefined = (plans as Record<string, Stage[]>)[
    build.id
  ];
  const related = builds
    .filter((b) => b.id !== build.id)
    .sort(
      (a, b) =>
        Number(b.class === build.class) - Number(a.class === build.class),
    )
    .slice(0, 3);
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      ["Home", "/"],
      ["Builds", "/builds"],
      [build.name, "/builds/" + build.id],
    ].map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: origin + path,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(crumbs).replace(/</g, "\\u003c"),
        }}
      />
      <BuildGuide key={build.id} build={build} stages={stages ?? []} allocation={allocations[build.id as keyof typeof allocations]} />
      <nav aria-label="Plan gear upgrades" className="wrap relatedBuilds">
        <b>Plan your upgrades</b>
        <Link href="/prices" prefetch={false}>Item price index</Link>
        <Link href="/currency/divine-to-exalted" prefetch={false}>Divine to Exalted rate</Link>
        <Link href="/farming">Farming guide</Link>
      </nav>
      <nav aria-label="Related builds" className="wrap relatedBuilds">
        <b>More PoE 2 builds</b>
        {related.map((b) => (
          <Link key={b.id} href={"/builds/" + b.id}>
            {b.name}
          </Link>
        ))}
      </nav>
    </>
  );
}
