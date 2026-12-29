"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, ChevronLeft, ChevronDown, SlidersHorizontal, Compass } from "lucide-react";
import { recommend, type ClearSpeed, type FarmGoal, type FarmProfile, type Mechanic, type Spending } from "@/lib/farming";

const mechanics: { id: Mechanic; name: string }[] = [
  { id: "essence", name: "Essences" }, { id: "expedition", name: "Expedition" },
  { id: "abyss", name: "Abyss" }, { id: "breach", name: "Breach" },
  { id: "ritual", name: "Ritual" }, { id: "delirium", name: "Delirium" },
];
const initial: FarmProfile = { tier: 5, spending: 0, clear: 1, goal: "progression", available: mechanics.map(m => m.id) };

const tips: Record<string,string> = {
  "atlas-progression": "Use a waystone you can clear reliably on a Powerful Map Boss node. Save higher tiers for bosses you can beat.",
  "self-sustain": "Run easy maps from your stash. Keep enough waystones for the next few runs before selling any extras.",
  essence: "Look for frozen monsters on your route. Release them if the modifiers look safe, then collect the Essences.",
  "alch-and-go": "Use an Orb of Alchemy on a normal waystone. Check the new modifiers before opening the map.",
  expedition: "Read the remnants before placing explosives. Avoid damage immunities that shut down your build.",
  "grand-expedition": "Start with a logbook and route your explosives through reward chests. Skip risky chains.",
  abyss: "Follow the fissure and clear each pack as it appears. Leave the encounter if the waves overwhelm you.",
  breach: "Open a Breach in an open area and keep moving as you clear packs. Compare Wombgift prices before processing them.",
  ritual: "Clear the altars and check the rewards before rerolling. Save enough Tribute for your best pick.",
  delirium: "Choose a straight route and clear packs as you follow the fog. Leave slow pickups for the way back.",
  "juiced-expedition": "Test a cheaper logbook first. Add remnant chains only if you can clear them consistently."
};

export default function FarmingAdvisor() {
  const [profile, setProfile] = useState<FarmProfile>(initial);
  const [chosen, setChosen] = useState("");
  const rows = recommend(profile);
  // For early currency runs, prioritise the repeatable stash route over Atlas progression.
  if (profile.goal === "currency" && rows[0]?.id === "atlas-progression") {
    const index = rows.findIndex(s => s.id === "self-sustain");
    if (index > 0) rows.unshift(...rows.splice(index, 1));
  }
  if (profile.goal === "variety") {
    const preferred = profile.tier === 15 ? "ritual" : profile.tier === 14 ? "abyss" : profile.tier === 10 ? "expedition" : "essence";
    const alternative = rows.findIndex(s => s.id === preferred);
    if (alternative > 0) rows.unshift(...rows.splice(alternative, 1));
  }
  const selected = rows.find(s => s.id === chosen) ?? rows[0];
  const change = <K extends keyof FarmProfile>(key: K, value: FarmProfile[K]) => {
    setProfile(p => ({ ...p, [key]: value }));
    setChosen("");
  };
  const toggle = (id: Mechanic, checked: boolean) => {
    const available = profile.available ?? mechanics.map(m => m.id);
    change("available", checked ? [...available, id] : available.filter(value => value !== id));
  };
  const index = selected ? rows.indexOf(selected) : 0;
  const cycle = (step: number) => setChosen(rows[(index + step + rows.length) % rows.length]?.id ?? "");
  return <section aria-label="Farming advisor" className="farm-advisor">
    <div className="farm-picks">
      <fieldset><legend>Map tier</legend><div>
        {([5,10,14,15] as const).map((tier,i) => <button type="button" key={tier} aria-pressed={profile.tier === tier} onClick={() => change("tier",tier)}>{["T1–5","T6–10","T11–14","T15+"][i]}</button>)}
      </div></fieldset>
      <fieldset><legend>Goal</legend><div>
        {(["progression","currency","variety"] as FarmGoal[]).map((goal,i) => <button type="button" key={goal} aria-pressed={profile.goal === goal} onClick={() => change("goal",goal)}>{["Push Atlas","Currency","Variety"][i]}</button>)}
      </div></fieldset>
    </div>
    <details className="farm-extra">
      <summary><SlidersHorizontal size={15}/>More options<ChevronDown size={14}/></summary>
      <div className="farm-controls">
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
      </div>
      <p>Available encounters</p>
      <div className="farm-mechanic-options">{mechanics.map(m => <label key={m.id}><input type="checkbox" checked={profile.available?.includes(m.id) ?? true} onChange={e => toggle(m.id, e.target.checked)}/>{m.name}</label>)}</div>
      <div className="farm-mechanic-options">
        <label><input type="checkbox" checked={profile.ownedAlchemy ?? false} onChange={e => change("ownedAlchemy", e.target.checked)}/>I own spare Alchemy Orbs</label>
        <label><input type="checkbox" checked={profile.ownedLogbooks ?? false} onChange={e => change("ownedLogbooks", e.target.checked)}/>I own Expedition Logbooks</label>
      </div>
      <button type="button" onClick={() => {setProfile(initial); setChosen("");}}>Reset all filters</button>
    </details>
    {selected && <article className="farm-result">
      <div className="farm-top">
        <span><Compass size={18}/>{index === 0 ? "Recommended" : "Alternative"}</span>
        {rows.length > 1 && <div>
          <button type="button" aria-label="Previous strategy" onClick={() => cycle(-1)}><ChevronLeft size={17}/></button>
          {index + 1} / {rows.length}
          <button type="button" aria-label="Next strategy" onClick={() => cycle(1)}><ChevronRight size={17}/></button>
        </div>}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h2>{selected.name}</h2>
        <div className="farm-meta"><span className={"farm-" + selected.difficulty.toLowerCase()}>{selected.difficulty}</span> · {selected.setup}</div>
        <p>{selected.id === "atlas-progression" && profile.tier > 5
          ? profile.tier === 15 ? "Run T15 maps you can finish consistently. Use spare waystones to reach unfinished Atlas objectives and avoid modifiers that counter your build." : "Use lower tiers to reach a Powerful Map Boss, then run the highest tier you can reliably finish. Keep spare waystones for the next route."
          : tips[selected.id] ?? selected.summary}</p>
        <p className="farm-take"><strong>Collect</strong> {selected.loot.join(" · ")}</p>
      </div>
      <details key={selected.id} className="farm-steps">
        <summary>Step-by-step guide <ChevronDown size={16}/></summary>
        <p>{selected.requirements}</p>
        <ol>{selected.steps.map(step => <li key={step}>{step}</li>)}</ol>
        <p><strong>Keep or sell?</strong> {selected.keep}</p>
        <p>{selected.warning}</p>
        <div className="farm-links"><Link href="/market">Currency prices</Link><Link href="/market?view=uniques">Unique prices</Link><a href={selected.source.url} target="_blank" rel="noopener noreferrer">Source ↗</a></div>
      </details>
    </article>}
  </section>;
}
