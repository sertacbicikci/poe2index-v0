import { getCurrencyExchangeLeagues, getOfficialDivineQuotes, getOfficialOrbQuotes } from "@poe2/core";
import type { CurrencyExchangeMarket } from "@poe2/core";

interface OfficialLeague { id?: string; startAt?: string | null; }
interface ExchangeResponse { next_change_id?: number; markets?: CurrencyExchangeMarket[]; }
interface LeagueResponse { leagues?: OfficialLeague[]; }

async function getPreferredLeague(available: string[]): Promise<string | undefined> {
  try {
    const response = await fetch("https://api.pathofexile.com/league?realm=poe2&type=main", {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return undefined;
    const data = await response.json() as LeagueResponse;
    const active = (data.leagues ?? [])
      .filter((league) => league.id && !/standard|hardcore|ssf/i.test(league.id))
      .sort((a, b) => Date.parse(b.startAt ?? "") - Date.parse(a.startAt ?? ""))
      .map((league) => league.id as string)
      .find((league) => available.includes(league));
    return active;
  } catch {
    return undefined;
  }
}

export async function GET(request: Request) {
  const currentHour = Math.floor(Date.now() / 3_600_000) * 3_600;
  const snapshotHour = currentHour - 3_600;
  const upstreamUrl = `https://web.poecdn.com/api/currency-exchange/poe2/${snapshotHour}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!upstream.ok) {
      return Response.json({ error: `GGG Currency Exchange returned HTTP ${upstream.status}.` }, { status: 502 });
    }
    const data = await upstream.json() as ExchangeResponse;
    const markets = Array.isArray(data.markets) ? data.markets : [];
    const marketLeagues = getCurrencyExchangeLeagues(markets);
    const officialCurrentLeague = await getPreferredLeague(marketLeagues);
    const leagues = [...new Set([...marketLeagues, ...(officialCurrentLeague ? [officialCurrentLeague] : [])])];
    const requestedLeague = new URL(request.url).searchParams.get("league");
    const league = requestedLeague && leagues.includes(requestedLeague)
      ? requestedLeague
      : officialCurrentLeague ?? marketLeagues.find((name) => !/standard|hardcore|ssf/i.test(name)) ?? marketLeagues[0] ?? "";

    return Response.json({
      source: "GGG PoE2 Currency Exchange",
      snapshotHour,
      snapshotAt: new Date(snapshotHour * 1000).toISOString(),
      nextChangeId: data.next_change_id ?? null,
      leagues,
      league,
      quotes: getOfficialOrbQuotes(markets, league),
      divineQuotes: getOfficialDivineQuotes(markets, league),
    }, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown upstream error";
    return Response.json({ error: `Could not load the official PoE2 Currency Exchange: ${message}` }, { status: 502 });
  }
}
