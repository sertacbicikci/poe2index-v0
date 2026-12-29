import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { seo } from "@/lib/seo";
import { Plot } from "./prices";
import { RateInput } from "./rate-input";
import type { Item } from "./prices";

export type Props = { params: Promise<{ slug: string }> };
const fmt = (v: number) =>
  v.toLocaleString("en-US", { maximumSignificantDigits: 5 });
async function lookup(props: Props, unique: boolean) {
  const { slug } = await props.params;
  const c = await catalog();
  const items = unique ? c.groups.get(slug) : undefined;
  const pair = unique ? undefined : c.pairs.find((p) => p.key === slug);
  if (!items && !pair) {
    if (c.partial) throw Error("Market data incomplete");
    notFound();
  }
  const first = items?.[0];
  const name = first?.name ?? pair!.from + " to " + pair!.to;
  const price = first?.price ?? pair!.rate;
  const unit = pair?.to ?? "Div";
  return { slug, c, items, pair, first, name, price, unit };
}
export async function meta(props: Props, unique: boolean) {
  const { slug, c, first, name, pair, price, unit } = await lookup(props, unique);
  return seo(
    (unique ? "/unique/" : "/currency/") + slug,
    name + (unique ? " Price" : " Exchange Rate") + " – PoE 2",
    `${first ? `${name}${first.base ? " (" + first.base + ")" : ""} is estimated at ${fmt(price)} Divine Orbs` : `1 ${pair!.from} = ${fmt(price)} ${unit}`} in ${c.league}. ${unique ? "Compare versions and available price history." : "Convert amounts and compare recent exchange rates."}`,
  );
}
async function history(item: Item, league: string) {
  const params = new URLSearchParams({
    league,
    type: item.type,
    id: String(item.id),
  });
  try {
    const response = await fetch(
      "https://poe.ninja/poe2/api/economy/stash/current/item/history?" + params,
      { next: { revalidate: 900 }, signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) return [];
    const days = (await response.json()) as {
      daysAgo: number;
      value: number;
    }[];
    return Array.from(
      { length: 14 },
      (_, i) =>
        days.find((d) => d.daysAgo === 14 - i && d.value > 0)?.value ?? NaN,
    );
  } catch {
    return [];
  }
}
export async function Detail(props: Props, unique: boolean) {
  const { c, items, pair, first, name, price, unit } = await lookup(
    props,
    unique,
  );
  const values = first
    ? await history(first, c.league)
    : pair!.r.series.slice(0, -1).map((v) => {
        const end = pair!.r.series.at(-1);
        if (v == null || end == null || v <= -100 || end <= -100) return NaN;
        const ratio = (100 + v) / (100 + end);
        return price * (pair!.reverse ? ratio : 1 / ratio);
      });
  values.push(price);
  const valid = values.filter(Number.isFinite);
  const related = Array.from(c.groups)
    .filter(([, rows]) =>
      rows.some((i) => i.type === first?.type && i.name !== name),
    )
    .slice(0, 6);
  return (
    <div
      className="wrap inner-page"
      style={{ maxWidth: 920, paddingBlock: 32 }}
    >
      <Link className="gold" href={unique ? "/market?view=uniques" : "/market"}>
        ← {unique ? "Unique prices" : "Currency exchange"}
      </Link>
      <header className="page-intro" style={{ marginBlock: 22 }}>
        <div>
          <div className="kicker">{c.league}</div>
          <h1>
            {name} {unique ? "price" : "exchange rate"}
          </h1>
          <p>{first ? `${first.name}${first.base ? " (" + first.base + ")" : ""} is estimated at ${fmt(price)} Divine Orbs in ${c.league}.` : `1 ${pair!.from} equals an estimated ${fmt(price)} ${unit} in ${c.league}.`}</p>
        </div>
      </header>
      <section className="panel" style={{ padding: 22 }}>
        <div className="row" style={{ flexWrap: "wrap", gap: 12 }}>
          {first?.icon && <img src={first.icon} width="48" height="48" style={{ objectFit: "contain" }} alt="" />}
          <span>
            {first
              ? [first.base, first.variant, first.count + " listings"]
                  .filter(Boolean)
                  .join(" · ")
              : "1 " + pair!.from + " ="}
          </span>
          <strong className="gold" style={{ fontSize: 23 }}>
            {fmt(price)} {unit}
          </strong>
        </div>
        {pair && <RateInput {...pair} />}
        {valid.length > 1 ? (
          <>
            <p className="note">
              Recorded range · {fmt(Math.min(...valid))} –{" "}
              {fmt(Math.max(...valid))} {unit}
            </p>
            <Plot values={values} unit={" " + unit} />
            <div
              style={{
                display: "flex",
                gap: 24,
                flexWrap: "wrap",
                marginTop: 12,
              }}
            >
              {[1, 7, 14].map((d) => {
                const prior = values.at(-1 - d);
                if (!prior || !Number.isFinite(prior)) return null;
                const pct = 100 * (price / prior - 1);
                return (
                  <span key={d}>
                    {d === 1 ? "1D" : d + "D"}{" "}
                    <b className={pct >= 0 ? "positive" : "negative"}>
                      {pct > 0 ? "+" : ""}
                      {pct.toFixed(2)}%
                    </b>
                  </span>
                );
              })}
            </div>
          </>
        ) : (
          <p className="note">No earlier prices available.</p>
        )}
        {unique && values.length === 15 && valid.length > 1 && (
          <details style={{ marginTop: 16 }}>
            <summary style={{ cursor: "pointer" }}>View daily prices (14 days)</summary>
            <table style={{ width: "100%", textAlign: "left", marginTop: 12 }}>
              <thead><tr><th scope="col">Day</th><th scope="col">Estimated price (Div)</th></tr></thead>
              <tbody>{values.slice().reverse().map((value, daysAgo) => (
                <tr key={daysAgo}><td>{daysAgo === 0 ? "Latest snapshot" : daysAgo + (daysAgo === 1 ? " day ago" : " days ago")}</td><td>{Number.isFinite(value) ? fmt(value) : "Unavailable"}</td></tr>
              ))}</tbody>
            </table>
          </details>
        )}
        <p className="note">
          <a href="https://poe.ninja/poe2/economy" target="_blank" rel="noreferrer">poe.ninja</a> ·{" "}
          {unique
            ? "Listing estimates for the most listed version."
            : "Estimated rates from Divine Orb quotes."}{" "}
          Gaps indicate missing data. {c.partial && "Some market data is currently unavailable."}
        </p>
        {items && items.length > 1 && (
          <>
            <h2>Other versions</h2>
            {items.slice(1).map((i) => (
              <p className="note" key={i.type + i.id}>
                {i.base} {i.variant} · {i.count} listings · {fmt(i.price)} Div
              </p>
            ))}
          </>
        )}
      </section>
      <nav aria-label="Economy tools" style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 20 }}>
        <Link href="/market" className="gold" prefetch={false}>Currency exchange</Link>
        <Link href="/market?view=uniques" className="gold" prefetch={false}>All unique item prices</Link>
        <Link href="/movers" className="gold" prefetch={false}>Market movers</Link>
      </nav>
      <h2 style={{ marginBlock: 20 }}>
        {unique ? "Related uniques" : "More exchange rates"}
      </h2>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {unique
          ? related.map(([k, rows]) => (
              <Link
                prefetch={false}
                className="gold"
                key={k}
                href={"/unique/" + k}
              >
                {rows[0]!.name}
              </Link>
            ))
          : c.pairs
              .filter((p) => p !== pair)
              .map((p) => (
                <Link
                  prefetch={false}
                  className="gold"
                  key={p.key}
                  href={"/currency/" + p.key}
                >
                  {p.from} → {p.to}
                </Link>
              ))}
      </div>
    </div>
  );
}
