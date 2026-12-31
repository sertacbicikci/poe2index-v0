import { notFound } from "next/navigation";
import { builds } from "@poe2/core";
import { seo } from "@/lib/seo";
import { BuildGuide, type Stage } from "@/components/guide/build-guide";
import plans from "@/components/guide/stages.json";
import "./guide.css";

type Props = { params: Promise<{ id: string }> };
async function findBuild({ params }: Props) {
  const { id } = await params;
  return builds.find(b => b.id === id) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const b = await findBuild(props);
  return seo("/builds/" + b.id, b.name + " – PoE 2 Build",
    `Explore the ${b.name} build for ${b.class} in Path of Exile 2. Review ${b.mainSkills.join(", ")}, gear choices and upgrade priorities.`);
}
export default async function Page(props: Props) {
  const build = await findBuild(props);
  const stages: Stage[] | undefined = (plans as Record<string,Stage[]>)[build.id];
  return <BuildGuide key={build.id} build={build} stages={stages ?? []}/>;
}
