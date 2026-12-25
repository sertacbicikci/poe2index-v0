import { BuildsPage } from "@/components/build-library";

export default async function Page({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const saved = (await searchParams).saved === "1";
  return <BuildsPage savedOnly={saved}/>;
}
