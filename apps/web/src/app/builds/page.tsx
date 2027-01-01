import { BuildsPage } from "@/components/build-library";

export default async function Page({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const saved = (await searchParams).saved === "1";
  return <BuildsPage savedOnly={saved}/>;
}

import { seo } from "@/lib/seo";
export async function generateMetadata({searchParams}: {searchParams: Promise<{saved?: string}>}) {
  return seo("/builds", "PoE 2 Builds – Leveling & Endgame Guides", "Find a Path of Exile 2 build by class or skill. Compare gear, support gems and passive trees for campaign leveling, early maps and endgame.", (await searchParams).saved !== "1");
}
