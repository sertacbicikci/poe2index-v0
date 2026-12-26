import { BuildsPage } from "@/components/build-library";

export default async function Page({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const saved = (await searchParams).saved === "1";
  return <BuildsPage savedOnly={saved}/>;
}

import { seo } from "@/lib/seo";
export async function generateMetadata({searchParams}: {searchParams: Promise<{saved?: string}>}) {
  return seo("/builds", "PoE 2 Builds – Classes, Skills & Gear", "Browse Path of Exile 2 builds by class and ascendancy. Compare core skills and equipment, then save your favorites.", (await searchParams).saved !== "1");
}
