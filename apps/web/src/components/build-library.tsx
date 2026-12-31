"use client";

import { BuildCost } from "./prices";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bookmark, ChevronLeft, ChevronRight, Flame, Heart, Search, UserRound, X } from "lucide-react";
import { builds, type BuildDefinition } from "@poe2/core";
import { SaveBuild, useSavedBuilds } from "./saved-builds";

export const cardDetails: Record<string, [string, string]> = {
  "ice-strike-invoker":["Ice Strike Invoker","Spud the King"],
  "sandblast-master-at-arms":["Sandblast Master at Arms","Fubgun"],
  "spark-comet-endgame":["Spark Comet Endgame","animeprincess"],
  "fubgun-lightning-arrow-endgame": ["Lightning Arrow Deadeye", "Fubgun"],
  "ronarray-whirling-martial-artist": ["Whirling Trinity Monk", "Ronarray"],
  "fubgun-lightning-arrow-leveling": ["Lightning Arrow Leveling", "Fubgun"],
  "deadrabb1t-ed-contagion-lich": ["ED Contagion Lich", "DeadRabb1t"],
  "animeprincess-spark-comet-stormweaver": ["Spark Comet Stormweaver", "animeprincess"],
  "ronarray-cyclone-master-at-arms": ["Cyclone / Charged Slash", "Ronarray"],
  "deadrabb1t-ed-contagion-infernalist": ["ED Contagion Infernalist", "DeadRabb1t"],
  "screamheart-shadow-daggers": ["Shadow Daggers", "Screamheart"],
  "fubgun-shadow-leveling": ["Shadow Leveling", "Fubgun"],
  "fgkorbyn-eviscerate-duelist": ["Flash Step Eviscerate", "FGKorbyn"],
};
const score=(v:string)=>parseFloat(v)*(v.toUpperCase().endsWith("K")?1000:1);
const popular = [...builds].sort((a,b) => score(b.favorites) - score(a.favorites));
const classes = Array.from(new Set(popular.map(b => b.class)));
const styles = Array.from(new Set(popular.map(b => b.playstyle)));
const featured = popular.filter((build, i) => popular.findIndex(b => b.class === build.class) === i);

export function BuildCard({ build, compact = false }: { build: BuildDefinition; compact?: boolean }) {
  const [title, author] = cardDetails[build.id] ?? [build.name, "Mobalytics"];
  const kind = build.class.toLowerCase();
  return <article className={"guide-card " + kind}>
    <Link href={"/builds/" + build.id} title={build.name}>
      <div className="guide-art">
        <img alt="" src={"/images/" + kind + ".webp"} width="764" height="337" loading={compact ? "eager" : "lazy"}/>
        <span className="class-tag">{build.class}</span>
      </div>
      <div className="guide-info">
        <h3>{title}</h3><BuildCost build={build}/>
        {!compact && <>
          <div className="guide-type">{build.ascendancy} <i/> {build.playstyle}</div>
          <p>{build.summary}</p>
          <div className="guide-stage">{build.stage} · Gear, gems &amp; tree</div>
        </>}
        <div className="guide-meta">
          <span><UserRound size={14}/>{author}</span>
          <span title="Favorites on Mobalytics"><Heart size={14}/>{build.favorites}</span>
        </div>
      </div>
    </Link>
    <SaveBuild build={build}/>
  </article>;
}

export function PopularBuilds() {
  const [offset, setOffset] = useState(0);
  const shift = (by: number) => setOffset(index => (index + by + featured.length) % featured.length);
  const visible = [...featured.slice(offset), ...featured.slice(0, offset)].slice(0,4);
  return <section className="home-section" aria-label="Popular builds" aria-roledescription="carousel">
    <div className="section-heading">
      <h2><Flame/>Popular Builds</h2><div className="gold-thread"/>
      <Link href="/builds" className="all-link">View all builds <ArrowRight size={16}/></Link>
      <div className="carousel-control">
        <button aria-label="Previous build" onClick={() => shift(-1)}><ChevronLeft size={17}/></button>
        <button aria-label="Next build" onClick={() => shift(1)}><ChevronRight size={17}/></button>
      </div>
    </div>
    <div className="guide-grid featured-guides" aria-live="polite">
      {visible.map(build => <BuildCard key={build.id} build={build} compact/>)}
    </div>
  </section>;
}

export function BuildsPage({ savedOnly }: { savedOnly: boolean }) {
  const [classFilter, setClassFilter] = useState("");
  const [playstyle, setPlaystyle] = useState("");
  const [query, setQuery] = useState("");
  const ids = useSavedBuilds();
  const filtered = popular.filter(build =>
    (!savedOnly || ids.includes(build.id)) &&
    (!classFilter || build.class === classFilter) &&
    (!playstyle || build.playstyle === playstyle) &&
    [build.name, build.ascendancy, build.class, ...build.mainSkills, ...(cardDetails[build.id] ?? [])]
      .join(" ").toLowerCase().includes(query.toLowerCase().trim())
  );
  const hasFilter = !!(query || classFilter || playstyle);
  const reset = () => { setClassFilter(""); setPlaystyle(""); setQuery(""); };
  return <div className="wrap inner-page">
    <header className="page-intro">
      <div><div className="kicker">Path of Exile 2</div>
        <h1>{savedOnly ? "Saved Builds" : "Path of Exile 2 Build Guides"}</h1>
        <p>{savedOnly ? "Your bookmarks on this browser." : "Find a class, compare skill setups, and follow a guide from leveling to endgame."}</p>
      </div>
      <Link href={savedOnly ? "/builds" : "/builds?saved=1"} className="cta secondary"><Bookmark size={16}/>{savedOnly ? "All builds" : "Saved builds (" + ids.length + ")"}</Link>
    </header>
    <div className="filter-bar">
      <label className="search-field"><Search size={17}/>
        <input type="search" aria-label="Search builds" placeholder="Search skills, builds, or creators…" value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <select aria-label="Class" value={classFilter} onChange={e => setClassFilter(e.target.value)}>
        <option value="">All classes</option>{classes.map(c => <option key={c}>{c}</option>)}
      </select>
      <select aria-label="Playstyle" value={playstyle} onChange={e => setPlaystyle(e.target.value)}>
        <option value="">All playstyles</option>{styles.map(s => <option key={s}>{s}</option>)}
      </select>
      {hasFilter && <button className="text-link" onClick={reset}><X size={14}/> Reset</button>}
    </div>
    <div className="list-summary"><span>{filtered.length} {filtered.length === 1 ? "guide" : "guides"}</span>Ranked by Mobalytics favorites</div>
    <div className="guide-grid library">
      {filtered.map(build => <BuildCard key={build.id} build={build}/>)}
    </div>
    {!filtered.length && <div className="empty-state">
      {hasFilter ? <>No matching guides.<button className="text-link" onClick={reset}>Clear filters</button></> :
        <>Use the bookmark on a guide to save it here.<Link className="text-link" href="/builds">Browse builds <ArrowRight size={15}/></Link></>}
    </div>}
  </div>;
}
