import { marketCache } from "@/lib/market-cache";

interface LeagueReply { id: string; name: string; }
interface EconomyItemLine {
  id: number;
  itemId?: string;
  sparkLine?: {data: (number|null)[]};
  explicitModifiers?: {statIds?: string[]}[];
  name?: string;
  baseType?: string;
  category?: string;
  primaryValue?: number;
  listingCount?: number;
  icon?: string;
  variant?: string;
  corrupted?: boolean;
}
interface ItemReply { lines?: EconomyItemLine[]; }
interface ExchangeReply {
  lines?: {id:string;primaryValue:number;sparkline?:{data:(number|null)[]}}[];
  core?: {
    primary?: string;
    items?: {id:string;name:string}[];
  };
}

const categories = ["UniqueWeapons", "UniqueArmours", "UniqueAccessories", "UniqueFlasks", "UniqueCharms", "UniqueJewels", "UniqueSanctumRelics", "UniqueTablets"];
const baseUrl = "https://poe.ninja/poe2/api/economy";

async function getCurrentLeague(): Promise<string | null> {
  const response = await fetch(`${baseUrl}/leagues`, { headers: { Accept: "application/json", "User-Agent": "PoE2-Companion-Hub/0.1 (economy lookup)" }, next: { revalidate: 300 } });
  if (!response.ok) return null;
  const leagues = await response.json() as LeagueReply[];
  return leagues.find((league) => !/standard|hardcore|ssf/i.test(league.id))?.id ?? null;
}

const headers = { Accept: "application/json", "User-Agent": "PoE2-Companion-Hub/0.1 (economy lookup)" };

const readCategory = marketCache("unique-category", async (league: string, type: string) => {
  const url = `${baseUrl}/stash/current/item/overview?${new URLSearchParams({ league, type })}`;
  // Cache the mapped rows only. Throw on upstream errors so a stale entry survives.
  const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw Error(`Market returned HTTP ${response.status}`);
  const data = await response.json() as ItemReply;
  if (!data.lines?.length) throw Error("Empty market category");
  return data.lines.map(line => ({
    id: line.id, name: line.name, base: line.baseType, slot: line.category?.replace(/\[([^|\]]+\|)?([^\]]+)\]/g,"$2") || type,
    price: line.primaryValue, primaryValue: line.primaryValue, count: line.listingCount ?? 0, icon: line.icon,
    variant: [line.variant, line.corrupted && "Corrupted"].filter(Boolean).join(" · "),
    mods: line.explicitModifiers?.flatMap(m=>m.statIds??[])??[], series: line.sparkLine?.data??[], type
  }));
});

export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("league");
  try {
    const league = requested?.trim() || await getCurrentLeague();
    if (!league) return Response.json({ error: "No active PoE2 league was found." }, { status: 502 });

    const [categoryReplies, exchangeReply] = await Promise.all([
      Promise.all(categories.map(type => readCategory(league, type).catch(() => []))),
      fetch(`${baseUrl}/exchange/current/overview?${new URLSearchParams({ league, type: "Currency" })}`, { headers, next: { revalidate: 300 } })
        .then(async (response) => response.ok ? await response.json() as ExchangeReply : null)
        .catch(() => null),
    ]);
    const items = categoryReplies.flat().filter(item => item.name && item.id && Number(item.price)>0);
    const primaryId = exchangeReply?.core?.primary ?? "";
    const primary = exchangeReply?.core?.items?.find(i=>i.id===primaryId);
    const currencies = exchangeReply?.lines?.map(i=>({id:i.id,price:i.primaryValue,series:i.sparkline?.data??[]}))??[];
    if(primaryId!=="divine") return Response.json({error:"Divine quotes unavailable."},{status:503});
    if (!items.length) return Response.json({ error: "Unique price data is not available for this league right now." }, { status: 502 });
    return Response.json({
      source: "poe.ninja PoE2 economy estimates",
      league,
      snapshotAt: new Date().toISOString(),
      partial: categoryReplies.some(rows => rows.length === 0),
      referenceCurrency: primary?.name ?? (primaryId || "league reference currency"),
      currencies, items: items.sort((a,b)=>b.count-a.count),
    }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown upstream error";
    return Response.json({ error: `Could not load PoE2 unique estimates: ${message}` }, { status: 502 });
  }
}
