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
export async function generateMetadata(props: Props) {
  const b = await findBuild(props);
  return seo("/builds/" + b.id, b.name + " – PoE 2 Build Guide", b.summary);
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
