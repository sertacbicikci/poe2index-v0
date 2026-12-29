import Link from "next/link";
import FarmingAdvisor from "@/components/farming-advisor";
import { strategies } from "@/lib/farming";
import { seo, origin } from "@/lib/seo";
import "./farming.css";

export const metadata = seo(
  "/farming",
  "PoE 2 Farming Guide – What Should I Farm Today?",
  "Find Path of Exile 2 currency farming strategies for your map tier, build and budget. Compare Atlas progression, Essences, Expedition, Abyss, Breach, Ritual and Delirium.",
);

export default function FarmingPage() {
  return <div className="wrap inner-page farming-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "WebPage", name: "PoE 2 Farming Guide – What Should I Farm Today?",
      url: origin + "/farming", description: "Compare Path of Exile 2 endgame farming strategies by character readiness, available encounters and additional spending.",
      inLanguage: "en", isPartOf: { "@type": "WebSite", name: "PoE2Index", url: origin },
      dateModified: "2026-12-30",
    }) }}/>
    <header className="farm-heading">
      <h1>What should I farm today?</h1>
    </header>
    <FarmingAdvisor/>
    <details className="farm-library"><summary>All farming guides ({strategies.length})</summary>
    <section className="farm-guide" aria-labelledby="farm-guide-title">
      <h2 id="farm-guide-title">PoE 2 endgame farming guide</h2>
      <p>New to maps? Sustain waystones and complete Atlas objectives before specialising. Once your build clears reliably, choose a mechanic you enjoy and compare its repeatable rewards with the time and supplies it consumes.</p>
      <div className="farm-guide-list">
        {strategies.map(s => <details key={s.id} id={s.id}>
          <summary><span><strong>{s.name}</strong><span>{s.summary}</span></span><span className="farm-expand">+</span></summary>
          <div className="farm-guide-content">
            <p><strong>Requirements:</strong> {s.requirements}</p>
            <ol>{s.steps.map(step => <li key={step}>{step}</li>)}</ol>
            <p><strong>Rewards:</strong> {s.loot.join(", ")}.</p>
            <p>{s.keep} {s.warning}</p>
            <a href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.label} ↗</a>
          </div>
        </details>)}
      </div>
    </section>
    </details>
    <details className="farm-library"><summary>FAQ & sources</summary>
    <section className="farm-guide farm-faq" aria-labelledby="farm-faq-title">
      <h2 id="farm-faq-title">PoE 2 farming questions</h2>
      <h3>What is the best currency farm for a new endgame character?</h3>
      <p>Start with safe maps from your own stash and map sustain. Try naturally available Essences or Expedition when your character can handle the encounters. Your goal is to keep playing without running out of waystones, not to match a high-investment creator's results.</p>
      <h3>Can I farm without spending Divine Orbs?</h3>
      <p>Yes. Run your own waystones and naturally occurring encounters. You can use spare consumables from your stash or sell their drops to fund later upgrades. Only purchase supplies when you choose to scale; their trade value still counts as a cost.</p>
      <h3>How do I know if a farming strategy is profitable?</h3>
      <p>Track a batch of runs: currency received, other items actually sold, value of waystones and consumables used, and total time including travel and trading. Compare similar tiers and exclude one-off jackpots when assessing repeatability. Check current <Link href="/market">currency exchange rates</Link> and <Link href="/market?view=uniques">unique item prices</Link> before valuing drops.</p>
      <p className="farm-research">Recommendations are editorial guidance informed by patch-era guides and player discussions, including <a href="https://www.youtube.com/watch?v=w0Pw2ftZ3N0" target="_blank" rel="noopener noreferrer">anime princess</a> and <a href="https://www.youtube.com/watch?v=V5aldzG2DGE" target="_blank" rel="noopener noreferrer">Ronarray</a>. These are not PoE2Index's measured drop rates. Current prices and league mechanics may change.</p>
    </section>
    </details>
    <span className="farm-version">Conquerors of Wraeclast · 1.0.1 · Reviewed Dec 29, 2026</span>
  </div>;
}
