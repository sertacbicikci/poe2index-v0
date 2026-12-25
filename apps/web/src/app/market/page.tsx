import { MarketPage } from "@/components/exchange";

type Params = { view?: string; currency?: string; search?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const view = typeof params.view === "string" ? params.view : "";
  const target = typeof params.currency === "string" ? params.currency : "";
  const search = typeof params.search === "string" ? params.search : "";
  return <MarketPage view={view} initialTarget={target} initialQuery={search}/>;
}
