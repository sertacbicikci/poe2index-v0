"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowRightLeft, Bell, ChevronRight, Coins, Gem, Map, RefreshCw, Search } from "lucide-react";
import { currencyIcon, trackedOrbs, type DivineExchangeQuote as Quote } from "@poe2/core";
import { UniqueTable } from "./dashboard";
import { usePrices } from "./prices";
import { CurrencyAlerts, FarmStrategyPanel } from "./market-panels";

interface Snapshot {
  league: string;
  leagues: string[];
  snapshotAt: string;
  divineQuotes: Quote[];
}

const catalogue: Quote[] = trackedOrbs.map(orb => ({
  id: orb.id, name: orb.name, iconUrl: currencyIcon(orb.metadataId),
  lowPerDivine: null, highPerDivine: null, volume: null, marketId: null,
}));
const tabs = [
  { id: "", label: "Exchange", Icon: ArrowRightLeft },
  { id: "uniques", label: "Unique prices", Icon: Gem },
  { id: "farming", label: "Atlas farming", Icon: Map },
  { id: "alerts", label: "Price alerts", Icon: Bell },
];
const previewIds = ["divine", "exalted", "chaos", "regal", "vaal"];
const number = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 5 });
const priced = (item: Quote) => (item.lowPerDivine ?? 0) > 0 && (item.highPerDivine ?? 0) > 0;
function estimate(item: Quote, amount = 1, reverse = false) {
  const rate = item.averagePerDivine;
  if (!rate || !Number.isFinite(amount) || amount <= 0) return formatQuote(item, amount, reverse);
  return "≈ " + number.format(reverse ? amount / rate : amount * rate);
}

function formatQuote(item: Quote, amount = 1, reverse = false) {
  const { lowPerDivine: low, highPerDivine: high } = item;
  if (!low || !high || !Number.isFinite(amount) || amount <= 0) return "—";
  const min = number.format(reverse ? amount / high : amount * low);
  const max = number.format(reverse ? amount / low : amount * high);
  return min === max ? min : min + " – " + max;
}

function useEconomy() {
  const {league, setLeague} = usePrices();
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Snapshot | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const retry = () => setAttempt(n => n + 1);
  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    setStatus("loading");
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    void fetch("/api/economy" + (league ? "?league=" + encodeURIComponent(league) : ""), {
      signal: controller.signal, cache: "no-store",
    }).then(async response => {
      if (!response.ok) throw Error("Exchange unavailable");
      const result = await response.json() as Snapshot;
      if (!result.league || !result.divineQuotes.length || (league && result.league !== league)) throw Error("No rates available");
      if (current) { setData(result); setStatus("ready"); }
    }).catch(() => { if (current) setStatus("error"); }).finally(() => window.clearTimeout(timeout));
    const interval = window.setInterval(retry, 5 * 60_000);
    return () => { current = false; controller.abort(); window.clearInterval(interval); window.clearTimeout(timeout); };
  }, [league, attempt]);
  const items = useMemo(() => {
    const live = data?.divineQuotes ?? [];
    const known = new Set(live.map(q => q.id));
    return [...live, ...catalogue.filter(q => !known.has(q.id))];
  }, [data]);
  return { items, data, status, retry, changeLeague: (value: string) => setLeague(value) };
}

function Orb({ item }: { item: Quote }) {
  const [failed, setFailed] = useState("");
  return <span className="orb" aria-hidden="true">
    {failed === item.iconUrl ? <Gem size={21}/> :
      <img key={item.iconUrl} src={item.iconUrl} alt="" loading="lazy" width="44" height="44" onError={() => setFailed(item.iconUrl)}/>}
  </span>;
}

function Source({ data, status, retry }: ReturnType<typeof useEconomy>) {
  return <div className="rate-source">
    <span aria-live="polite">{status === "error" ? (data ? "Refresh failed. Showing last available rates. " : "GGG exchange rates unavailable. ") :
      status === "loading" ? "Checking GGG exchange rates… " : "GGG Currency Exchange · "}
      {data && <>{data.league} · <time dateTime={data.snapshotAt}>{new Date(data.snapshotAt).toLocaleString("en-US", { day:"numeric", month:"short", hour:"numeric", minute:"2-digit", timeZoneName:"short" })}</time></>}
    </span>
    <button className="text-link" disabled={status === "loading"} onClick={retry}><RefreshCw size={13}/>{status === "error" ? "Retry" : "Refresh"}</button>
  </div>;
}

export function ExchangePreview() {
  const market = useEconomy();
  return <section className="home-section">
    <div className="section-heading"><h2><Coins/>Currency Exchange</h2><div className="gold-thread"/>
      <Link href="/market" className="all-link">View economy <ArrowRight size={16}/></Link>
    </div>
    <div className="exchange-strip">
      {previewIds.map(id => {
        const item = market.items.find(q => q.id === id)!;
        return <Link key={id} href={id === "divine" ? "/market" : "/market?currency=" + id}
          title={priced(item) && id !== "divine" ? "Hourly range: " + formatQuote(item) : undefined}>
          <Orb item={item}/><div><strong>{id === "divine" ? "1 Divine Orb" : estimate(item)}</strong>
          <span>{id === "divine" ? "Base currency" : item.name}</span></div>
          {id === "divine" && <ArrowRightLeft size={18}/>}
        </Link>;
      })}
    </div>
    <Source {...market}/>
  </section>;
}

function Exchange({ items, initialTarget, initialQuery, status }: {
  items: Quote[]; initialTarget: string; initialQuery: string; status: string;
}) {
  const [amount, setAmount] = useState("1");
  const [target, setTarget] = useState(initialTarget || "exalted");
  const [reverse, setReverse] = useState(initialTarget === "divine");
  const [query, setQuery] = useState(initialQuery);
  const [direct, setDirect] = useState(false);
  const [count, setCount] = useState(24);
  const converter = useRef<HTMLElement>(null);
  const divine = items.find(item => item.id === "divine")!;
  const choices = items.filter(item => item.id !== "divine");
  const selected = choices.find(item => item.id === target) ?? choices.find(item => item.id === "exalted")!;
  const results = choices.filter(item => (!direct || priced(item)) && item.name.toLowerCase().includes(query.toLowerCase().trim()));
  const fixed = <span className="fixed-currency"><Orb item={divine}/>{divine.name}</span>;
  const variable = <label className="variable-currency">
    <Orb item={selected}/>
    <select aria-label="Exchange currency" value={selected.id} onChange={e => setTarget(e.target.value)}>
      {choices.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
  </label>;
  return <>
    <section ref={converter} className="converter card">
      <h2>Currency Converter</h2>
      <div className="swap-fields">
        <div><span>You have</span><div className="swap-input">
          <input aria-label="Amount to exchange" type="number" step="any" min="0" value={amount} onChange={e => setAmount(e.target.value)}/>
          {reverse ? variable : fixed}
        </div></div>
        <button className="swap-button" aria-label="Reverse exchange direction" title="Reverse exchange direction" onClick={() => setReverse(!reverse)}><ArrowRightLeft size={19}/></button>
        <div><span>Estimated return</span><div className="swap-input">
          <output aria-live="polite">{estimate(selected, Number(amount), reverse)}</output>
          {reverse ? fixed : variable}
        </div></div>
      </div>
      <p>{!Number(amount) || Number(amount) < 0 ? "Enter a positive amount." : selected.averagePerDivine ?
        <>Based on the volume-weighted hourly rate. The hourly range for this amount is <strong>{formatQuote(selected, Number(amount), reverse)} {reverse ? divine.name : selected.name}</strong>.</> : priced(selected) ?
        "Based on the lowest and highest ratios traded during the reported hour." :
        status === "ready" ? "No direct Divine Orb trades reported for this item during the selected hour." :
        status === "error" ? "Conversion needs an exchange rate. Retry the exchange above." : "Waiting for hourly rates…"}</p>
    </section>
    <div className="filter-bar quotes-filter">
      <label className="search-field"><Search size={17}/><input type="search" aria-label="Search exchange items" value={query}
        placeholder="Search orbs, omens, splinters…" onChange={e => { setQuery(e.target.value); setCount(24); }}/></label>
      <label className="direct-filter"><input type="checkbox" checked={direct} onChange={e => { setDirect(e.target.checked); setCount(24); }}/>Direct trades only</label>
      <span>{results.length} items</span>
    </div>
    <div className="card quotes-table">
      <div className="quote-row"><span>Currency</span><span>Range per Divine</span><span>Volume</span></div>
      {results.slice(0, count).map(item => <button key={item.id} className="quote-row" aria-pressed={item.id === selected.id}
        onClick={() => { setTarget(item.id); converter.current?.scrollIntoView({block: "start"}); }}>
        <span><Orb item={item}/>{item.name}</span><strong>{formatQuote(item)}</strong>
        <span>{item.volume?.toLocaleString("en-US") ?? "—"}</span><ChevronRight size={16}/>
      </button>)}
      {!results.length && <div className="empty-state">No matching currencies.
        <button className="text-link" onClick={() => { setQuery(""); setDirect(false); }}>Clear filters</button>
      </div>}
    </div>
    {count < results.length && <button className="show-more cta secondary" onClick={() => setCount(count + 24)}>Show more ({results.length - count} left)</button>}
  </>;
}

export function MarketPage({ view, initialTarget, initialQuery }: { view: string; initialTarget: string; initialQuery: string }) {
  const market = useEconomy();
  const { data } = market;
  const {setLeague}=usePrices();
  useEffect(()=>{ if(data) setLeague(data.league); },[data,setLeague]);
  const active = tabs.find(t => t.id === view)?.id ?? "";
  return <div className="wrap inner-page">
    <header className="page-intro">
      <div><div className="kicker">Path of Exile 2</div><h1>{tabs.find(t => t.id === active)?.label ?? "Currency exchange"}</h1>
        <p>Compare in-game rates, check a drop, or track a currency.</p>
      </div>
      {data && active !== "farming" && <select aria-label="League" disabled={market.status === "loading"} value={data.league}
        onChange={e => market.changeLeague(e.target.value)}>
        {data.leagues.map(name => <option key={name}>{name}</option>)}
      </select>}
    </header>
    <nav className="market-tabs" aria-label="Economy">
      {tabs.map(({ id, label, Icon }) => <Link key={id} aria-current={active === id ? "page" : undefined}
        href={id ? "/market?view=" + id : "/market"}><Icon size={16}/>{label}</Link>)}
    </nav>
    {(active === "" || active === "alerts") && <Source {...market}/>}
    {active === "" && <Exchange key={JSON.stringify([initialTarget, initialQuery])} items={market.items} status={market.status}
      initialTarget={initialTarget} initialQuery={initialQuery}/>}
    {active === "uniques" && <UniqueTable key={initialQuery} initial={initialQuery}/>}
    {active === "farming" && <FarmStrategyPanel/>}
    <div hidden={active !== "alerts"}><CurrencyAlerts league={data?.league ?? ""} snapshotAt={data?.snapshotAt ?? ""} divineQuotes={data?.divineQuotes ?? []}/></div>
  </div>;
}
