import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesCombined, Hammer, HeartPulse, MessagesSquare, Swords } from "lucide-react";
import { PopularBuilds } from "./build-library";
import { ExchangePreview } from "./exchange";

export const shortcuts = [
  { href: "/craft", title: "Craft Judge", description: "Check affix slots and upgrade odds.", Icon: Hammer },
  { href: "/doctor", title: "Build Doctor", description: "Find your character’s weakest stats.", Icon: HeartPulse },
  { href: "/community", title: "Community Q&A", description: "Ask other exiles for advice.", Icon: MessagesSquare },
];

export function Shortcuts() {
  return <div className="shortcuts">
    {shortcuts.map(({ href, title, description, Icon }) => <Link href={href} key={href}>
      <Icon/><div><h3>{title}</h3><p>{description}</p></div><ArrowUpRight size={16}/>
    </Link>)}
  </div>;
}

export function Dashboard() {
  return <>
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-scene" aria-hidden="true"/>
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <div className="league-name"><span className="league-beacon"/>Conquerors of Wraeclast<span className="flourish"/></div>
          <h1 id="hero-title">Path of Exile 2<br/><span>Companion Hub</span></h1>
          <p>Build guides, currency rates, and tools for every exile.</p>
          <div className="hero-actions">
            <Link href="/builds" className="cta filled"><Swords size={18}/>Explore builds</Link>
            <Link href="/market" className="cta secondary"><ChartNoAxesCombined size={18}/>View economy</Link>
          </div>
        </div>
        <a className="league-date" href="https://store.steampowered.com/news/app/2694490/view/698783137904199598" target="_blank" rel="noreferrer"
           title="Estimated from a 3–4 month league cycle. Open the league announcement.">
          <CalendarDays size={15}/>Estimated league end <strong>Mar 11 – Apr 11, 2027</strong><ArrowUpRight size={14}/>
        </a>
      </div>
      <div className="edge-jewel" aria-hidden="true"><i/></div>
    </section>
    <div className="wrap dashboard">
      <PopularBuilds/>
      <ExchangePreview/>
      <section className="home-section">
        <div className="section-heading"><h2><Hammer/>Player Resources</h2><div className="gold-thread"/>
          <Link className="all-link" href="/tools">All tools <ArrowRight size={16}/></Link>
        </div>
        <Shortcuts/>
      </section>
    </div>
  </>;
}
