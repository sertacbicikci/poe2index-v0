import Link from "next/link";
import { notFound } from "next/navigation";
import { builds } from "@poe2/core";
import { seo } from "@/lib/seo";
import { BuildDetailPage } from "@/components/tools";

type Props = { params: Promise<{ id: string }> };
async function findBuild({ params }: Props) {
  const { id } = await params;
  return builds.find(b => b.id === id) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const b = await findBuild(props);
  return seo("/builds/" + b.id, b.name + " – PoE 2 Build Guide",
    `Explore the ${b.name} build for ${b.class} in Path of Exile 2. Review ${b.mainSkills.join(", ")}, gear choices and upgrade priorities.`);
}
export default async function Page(props: Props) {
  const build = await findBuild(props);
  return <>
    <BuildDetailPage buildId={build.id}/>
    <div className="wrap" style={{ paddingBlock: 20 }}>
      <section className="panel" style={{ padding: 20 }}>
        <h2>Plan your build budget</h2>
        <p className="note">Compare gear prices and currency rates before buying your next upgrade.</p>
        <nav aria-label="Build budget tools" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          <Link className="gold" prefetch={false} href="/market?view=uniques">Unique item prices</Link>
          <Link className="gold" prefetch={false} href="/market">Currency exchange</Link>
          <Link className="gold" prefetch={false} href="/mirror">Road to Mirror</Link>
        </nav>
      </section>
    </div>
  </>;
}
