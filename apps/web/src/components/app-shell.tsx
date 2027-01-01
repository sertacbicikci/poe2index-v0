"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUp, Bell, Bookmark, ChevronRight, Menu, Search, UserRound, X } from "lucide-react";
import { builds, trackedOrbs } from "@poe2/core";
import { Prices, usePrices } from "./prices";
import { Activity, Swords, Flame, Gem, MessagesSquare, Map as MapIcon } from "lucide-react";
import { SavedBuildsProvider, useSavedBuilds } from "./saved-builds";
import { AnalyticsPreferences } from "./analytics";

const nav = [
  {href:"/", label:"Economy", Icon:Activity}, {href:"/builds",label:"Builds",Icon:Swords},
  {href:"/movers",label:"Market Movers",Icon:Flame}, {href:"/farming",label:"Farming",Icon:MapIcon}, {href:"/mirror",label:"Road to Mirror",Icon:Gem}, {href:"/forum",label:"Forum",Icon:MessagesSquare}
];
const destinations = [
  ...nav,
  { href:"/market", label:"Currency exchange" },
  { href:"/market?view=uniques",label:"Unique prices" },
  { href:"/market?view=alerts",label:"Price alerts" }
].map(item => ({ ...item, kind: "Page", terms: item.href === "/farming" ? "Farming strategy currency farm atlas waystone essence expedition abyss breach ritual delirium" : item.label }));

const directory = [
  ...destinations,
  ...builds.map(b => ({ href: "/builds/" + b.id, label: b.name, kind: b.class, terms: [b.name, b.class, b.ascendancy, ...b.mainSkills].join(" ") })),
  ...trackedOrbs.map(orb => ({ href: "/market?currency=" + orb.id, label: orb.name, kind: "Currency", terms: orb.name })),
];

function HubSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const open = () => { dialog.current?.showModal(); input.current?.focus(); };
  const close = () => dialog.current?.close();
  useEffect(() => {
    const hotkey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", hotkey);
    return () => window.removeEventListener("keydown", hotkey);
  }, []);
  const term = query.toLowerCase().trim();
  const {feed}=usePrices();
  const uniques=term?(feed?.items??[]).filter(i=>i.name.toLowerCase().includes(term)).slice(0,6).map(i=>({
    href:"/market?view=uniques&search="+encodeURIComponent(i.name), label:i.name, kind:"Unique",terms:i.name
  })):[];
  const results = term ? [...new Map(uniques.map(i=>[i.href,i])).values(),...directory.filter(item => item.terms.toLowerCase().includes(term))].slice(0, 12) : destinations;
  const marketSearch = "/market?view=uniques&search=" + encodeURIComponent(term);
  return <>
    <button className="icon-link" title="Search (Ctrl+K)" aria-label="Search" onClick={open}><Search/><span>Search items…</span><kbd>Ctrl K</kbd></button>
    <dialog ref={dialog} className="hub-search" aria-label="Search the companion" onClose={() => setQuery("")}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <form className="search-line" onSubmit={event => { event.preventDefault(); close(); router.push(results[0]?.href ?? marketSearch); }}>
        <Search size={19}/><input ref={input} type="search" aria-label="Search builds, currencies and Uniques"
          value={query} onChange={event => setQuery(event.target.value)} placeholder="Search builds, currencies and Uniques…"/>
        <button type="button" className="icon-link" aria-label="Close search" onClick={close}><X/></button>
      </form>
      <div className="search-links">
        {results.map(item => <Link key={item.href} href={item.href} onClick={close}>
          <span>{item.label}</span><small>{item.kind}</small><ChevronRight size={15}/>
        </Link>)}
        {term && <Link className="gold" href={marketSearch} onClick={close}>Search Unique prices for “{query.trim()}” <ArrowRight size={15}/></Link>}
      </div>
    </dialog>
  </>;
}

function SiteHeader() {
  const path = usePathname();
  const saved = useSavedBuilds();
  const [menu, setMenu] = useState(false);
  const [member, setMember] = useState("");
  useEffect(() => {
    setMenu(false);
    let current = true;
    const refresh = () => {
      void fetch("/api/community/auth", { cache: "no-store" })
        .then(res => res.json()).then(data => { if (current) setMember(data.user?.displayName ?? ""); })
        .catch(() => {});
    };
    refresh();
    window.addEventListener("membership-change", refresh);
    return () => { current = false; window.removeEventListener("membership-change", refresh); };
  }, [path]);

  return <header className="masthead" onKeyDown={event => { if (event.key === "Escape") setMenu(false); }}>
    <div className="wrap mast-inner">
      <Link href="/" className="wordmark" aria-label="PoE2Index home" onClick={() => setMenu(false)}>
        <img src="/images/sigil.svg" width="42" height="46" alt=""/><span>PoE2<span>Index</span></span>
      </Link>
      <nav aria-label="Main" id="primary-nav" className={menu ? "primary-nav expanded" : "primary-nav"}>
        {nav.map(item => {
          const active = path === item.href || (item.href !== "/" && path.startsWith(item.href + "/")) ||
            (item.href === "/" && path === "/market");
          return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
            onClick={() => setMenu(false)}><item.Icon size={16}/>{item.label}</Link>;
        })}
      </nav>
      <div className="header-actions">
        <HubSearch/>
        <Link className="icon-link" aria-label="Saved builds" title="Saved builds" href="/builds?saved=1" onClick={() => setMenu(false)}>
          <Bookmark/>{saved.length > 0 && <span className="saved-dot"/>}
        </Link>
        <Link className="icon-link" aria-label="Currency alerts" title="Currency alerts" href="/market?view=alerts" onClick={() => setMenu(false)}><Bell/></Link>
        <span className="header-rule"/>
        <Link className="member-link" href="/community#member-access" onClick={() => setMenu(false)}>
          <UserRound size={16}/><span>{member || "Sign in"}</span>
        </Link>
        <button className="icon-link menu-toggle" aria-label={menu ? "Close navigation" : "Open navigation"}
          aria-expanded={menu} aria-controls="primary-nav" onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>
      </div>
    </div>
    {menu && <button className="menu-backdrop" aria-label="Dismiss menu" onClick={() => setMenu(false)}/>}
  </header>;
}

export function AppShell({ children }: { children: ReactNode }) {
  return <SavedBuildsProvider>
    <div id="page-top" className="site">
      <Prices><SiteHeader/>
      <main className="page-body">{children}</main></Prices>
      <footer className="site-footer"><div className="wrap">
        <img src="/images/sigil.svg" alt="" width="25" height="28"/>
        <span>PoE2Index · Independent fan project. Not affiliated with Grinding Gear Games.</span>
        <a href="https://x.com/Poe2Index" target="_blank" rel="noopener noreferrer" style={{ whiteSpace: "nowrap" }}>@Poe2Index on X</a>
        <Link href="/prices" prefetch={false}>Price index</Link>
        <AnalyticsPreferences/>
        <a href="#page-top">Back to top <ArrowUp size={14}/></a>
      </div></footer>
    </div>
  </SavedBuildsProvider>;
}
