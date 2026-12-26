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
  return seo("/builds/" + b.id, b.name + " – PoE 2 Build",
    `Explore the ${b.name} build for ${b.class} in Path of Exile 2. Review ${b.mainSkills.join(", ")}, gear choices and upgrade priorities.`);
}
export default async function Page(props: Props) {
  return <BuildDetailPage buildId={(await findBuild(props)).id}/>;
}
