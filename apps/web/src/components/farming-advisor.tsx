"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, ArrowUpRight } from "lucide-react";
import { recommend, type ClearSpeed, type FarmGoal, type FarmProfile, type Mechanic, type Spending, type Strategy } from "@/lib/farming";

const mechanics: { id: Mechanic; name: string }[] = [
  { id: "essence", name: "Essences" }, { id: "expedition", name: "Expedition" },
  { id: "abyss", name: "Abyss" }, { id: "breach", name: "Breach" },
  { id: "ritual", name: "Ritual" }, { id: "delirium", name: "Delirium" },
];
const initial: FarmProfile = { tier: 5, spending: 0, clear: 0, goal: "progression", available: mechanics.map(m => m.id) };

function StrategyDetail({ strategy }: { strategy: Strategy }) {
  return <div id="farming-plan" className="farm-detail">
    <div className="farm-detail-head">
      <h3>{strategy.name}</h3>
      <span className={"farm-difficulty farm-" + strategy.difficulty.toLowerCase()}>{strategy.difficulty}</span>
    </div>
    <p className="farm-summary">{strategy.summary}</p>
    <div className="farm-detail-grid">
      <div><h4>How to farm</h4><ol>{strategy.steps.map(step => <li key={step}>{step}</li>)}</ol></div>
      <div>
        <h4>What to collect</h4>
        <ul className="farm-loot">{strategy.loot.map(item => <li key={item}>{item}</li>)}</ul>
        <h4>Requirements</h4><p>{strategy.requirements}</p>
        <h4>Keep or sell?</h4><p>{strategy.keep}</p>
      </div>
    </div>
    <div className="farm-note"><strong>Watch out:</strong> {strategy.warning}</div>
    <div className="farm-links">
      <Link href="/market">Check currency prices <ArrowUpRight size={14}/></Link>
      <Link href="/market?view=uniques">Check unique prices <ArrowUpRight size={14}/></Link>
      <a href={strategy.source.url} target="_blank" rel="noopener noreferrer">{strategy.source.label} <ArrowUpRight size={14}/></a>
    </div>
  </div>;
}

export default function FarmingAdvisor() {
  const [profile, setProfile] = useState<FarmProfile>(initial);
  const [chosen, setChosen] = useState("");
  const rows = recommend(profile);
  const selected = rows.find(s => s.id === chosen) ?? rows[0];
  const change = <K extends keyof FarmProfile>(key: K, value: FarmProfile[K]) => {
    setProfile(p => ({ ...p, [key]: value }));
    setChosen("");
  };
  const toggle = (id: Mechanic, checked: boolean) => {
    const available = profile.available ?? mechanics.map(m => m.id);
    change("available", checked ? [...available, id] : available.filter(value => value !== id));
  };
  return <section aria-labelledby="farm-strategies-heading" className="farm-advisor">
    <div className="farm-controls">
      <label>Map tier
        <select value={profile.tier} onChange={e => change("tier", Number(e.target.value))}>
          <option value={5}>Tier 1–5</option><option value={10}>Tier 6–10</option><option value={14}>Tier 11–14</option><option value={15}>Tier 15+</option>
        </select>
      </label>
      <label>Additional spending
        <select value={profile.spending} onChange={e => change("spending", Number(e.target.value) as Spending)}>
          <option value={0}>No purchases</option><option value={1}>Basic supplies</option>
          <option value={2}>Tablets & logbooks</option><option value={3}>High investment</option>
        </select>
      </label>
      <label>Map clearing
        <select value={profile.clear} onChange={e => change("clear", Number(e.target.value) as ClearSpeed)}>
          <option value={0}>Still struggling</option><option value={1}>Comfortable</option><option value={2}>Fast & powerful</option>
        </select>
      </label>
      <label>Goal
        <select value={profile.goal} onChange={e => change("goal", e.target.value as FarmGoal)}>
          <option value="progression">Atlas progression</option><option value="currency">Currency farming</option><option value="variety">Variety</option>
        </select>
      </label>
    </div>
    <p className="farm-caption">No purchases uses items you already own and natural encounters. Tier ranges are suggested readiness, not unlock requirements.</p>
    <details className="farm-mechanics">
      <summary>Available encounters & owned supplies</summary>
      <div className="farm-mechanic-options">{mechanics.map(m => <label key={m.id}><input type="checkbox" checked={profile.available?.includes(m.id) ?? true} onChange={e => toggle(m.id, e.target.checked)}/>{m.name}</label>)}</div>
      <p>Uncheck mechanics you cannot access or do not want to farm. Regular maps remain available.</p>
      <div className="farm-mechanic-options">
        <label><input type="checkbox" checked={profile.ownedAlchemy ?? false} onChange={e => change("ownedAlchemy", e.target.checked)}/>I own spare Alchemy Orbs</label>
        <label><input type="checkbox" checked={profile.ownedLogbooks ?? false} onChange={e => change("ownedLogbooks", e.target.checked)}/>I own Expedition Logbooks</label>
      </div>
    </details>
    <div className="farm-list-heading">
      <h2 id="farm-strategies-heading">Suitable strategies</h2>
      <span role="status" aria-live="polite">{rows.length} strategies</span>
    </div>
    <div className="farm-list">
      <div className="farm-table-scroll">
        <table>
          <thead><tr><th scope="col">Strategy</th><th scope="col">Setup</th><th scope="col">Difficulty</th></tr></thead>
          <tbody>{rows.map((s, i) => <tr key={s.id} className={selected?.id === s.id ? "farm-row-selected" : ""}>
            <th scope="row"><button type="button" aria-controls="farming-plan" aria-expanded={selected?.id === s.id} onClick={() => setChosen(s.id)}>
              <span>{s.name}{i === 0 && <small className="farm-best">Recommended</small>}</span><ChevronRight size={16} className="farm-chevron"/>
            </button></th>
            <td>{s.setup}</td><td><span className={"farm-difficulty farm-" + s.difficulty.toLowerCase()}>{s.difficulty}</span></td>
          </tr>)}</tbody>
        </table>
      </div>
      {selected ? <StrategyDetail strategy={selected}/> : <p className="farm-detail">No matching strategy. Try a lower map tier or include more encounters.</p>}
    </div>
    <p className="farm-caption">Recommendations prioritise readiness and your goal, not guaranteed profit. The tool does not estimate Divine Orbs per hour without measured runs.</p>
  </section>;
}
