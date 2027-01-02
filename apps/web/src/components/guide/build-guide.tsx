"use client";
import { useEffect, useRef, useState } from "react";
import type { BuildDefinition } from "@poe2/core";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, Maximize, X } from "lucide-react";
import { cardDetails } from "../build-library";
import { BuildCost } from "../prices";
import { SaveBuild } from "../saved-builds";
import positions from "./positions.json";
import planners from "./planner-tabs.json";
import { byLevel, exampleAt, guideUrl } from "./variant";
import sourceSkills from "./source-skills.json";
import gems from "./gems.json";

type Variant = {label:string; example:number | null; level:number; tip?:string; sourceId?:string};
type Plan = {initial?:number; route:number[][]; variants:Variant[]; note:string};
const snapshots: Record<string, Record<string, string[][]>> = sourceSkills;
export type Stage = {
  treeLevel?: number;
  label: string;
  title: string;
  tip: string;
  note: string;
  advice?: string[];
  gear: (string[] | null)[];
  skills: string[][];
  pair?: boolean;
  unarmed?: boolean;
  alternative?: Stage;
};
type Info = {
  slug: string;
  title: string;
  context: string;
  description: string;
};
const gemList: Record<string, string[]> = gems;
const db = (slug: string) => "https://poe2db.tw/us/" + encodeURIComponent(slug);
function Icon({ id }: { id: string }) {
  return <span aria-hidden="true" className="picon" data-art={id} />;
}
function External({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a className="plink" href={href} target="_blank" rel="noopener noreferrer">
      {children} <ArrowUpRight size={13} />
    </a>
  );
}
type Props = { stage: Stage; build: BuildDefinition; open: (x: Info) => void };
function swaps({ stage, build }: Props) {
  const sets: Record<number, [string, string, string]> = {
    1: ["", "", "Main setup"],
  };
  const id = build.id;
  if (id === "sandblast-master-at-arms") {
    sets[2] = [
      "Corroded_Longsword",
      "Vampiric_Longsword",
      "Example bases only. Use two physical swords, one with vampiric sand discs.",
    ];
    sets[3] = [
      "Greentusk",
      "",
      "Use Engage for Frenzy charges before switching to Set 2.",
    ];
  }
  if (id === "spark-comet-endgame")
    sets[2] = [
      "Chiming_Staff",
      "",
      "Use Sigil of Power and Frost Bomb before switching back to Spark.",
    ];
  if (id.includes("cyclone")) {
    if (stage.label === "Speed")
      sets[2] = ["", "Wooden_Buckler", "Buckler for Parry"];
    else if (stage.label !== "Early maps")
      sets[2] = [
        "Glass_Shank",
        stage.label === "Lv. 1–10" ? "" : "Wooden_Buckler",
        "Dagger for Shroud. Add a buckler for Parry when available.",
      ];
    if (stage.pair)
      sets[3] = [
        "Greentusk",
        stage.label === "Early maps" ? "Corroded_Longsword" : "Greentusk",
        "Dual swords for Engage and Gladiator’s Prowess. Return to Set 1 for Cyclone.",
      ];
  }
  if (id.includes("eviscerate")) {
    sets[2] = ["Glass_Shank", "", "Optional movement swap for Shroud."];
    if (stage.pair)
      sets[3] = ["Greentusk", "", "Use Engage to generate Frenzy Charges."];
  }
  if (
    id.includes("stormweaver") &&
    ["Acts 4–6", "Spark", "Comet"].includes(stage.label)
  )
    sets[2] = [
      "Chiming_Staff",
      "",
      "Use Sigil of Power before switching back.",
    ];
  if (
    id.includes("lightning-arrow-endgame") &&
    stage.skills.some((x) => x[0] === "Voltaic_Mark")
  )
    sets[2] = [
      stage.gear[0]![0]!,
      stage.gear[2]?.[0] ?? "",
      "Assign Voltaic Mark here. Bow and quiver shown as examples.",
    ];
  return sets;
}
function sockets(stage: Stage, build: BuildDefinition, set: number) {
  const r: Record<number, string[]> = {};
  const id = build.id;
  const speed = stage.label === "Speed";
  const bow = id.includes("lightning-arrow-endgame");
  const low = Number(stage.label.match(/^Lv. (\d+)/)?.[1] || 0);
  const early = /^Act [12]$/.test(stage.label) || (low > 0 && low < 15);
  if (set === 1 && !stage.unarmed) {
    r[0] = [
      bow
        ? "Greater_Iron_Rune"
        : stage.label === "Comet"
          ? "Desert_Rune"
          : early
            ? "Lesser_Iron_Rune"
            : "Iron_Rune",
    ];
    if (stage.gear[2]?.[0]?.includes("Dagger")) r[2] = r[0]!;
  }
  if (!speed) r[1] = ["Lesser_Glacial_Rune"];
  if (!speed) r[9] = ["Lesser_Storm_Rune"];
  if (!speed) r[4] = ["Lesser_Desert_Rune"];
  if (bow) r[4] = ["Greater_Iron_Rune"];
  if (speed) {
    r[4] = ["Soul_Core_of_Jiquani", "Amanamus_Gaze"];
    r[9] = ["Bat_Idol"];
  }
  return r;
}
function Gear(props: Props) {
  const { stage, open, build } = props;
  const sets = swaps(props);
  const [set, pick] = useState(1);
  const [index, setIndex] = useState(
    stage.unarmed ? 7 : stage.label === "Speed" ? 4 : 0,
  );
  const [left, right, note] = sets[set]!;
  const gear = stage.gear.slice();
  if (set !== 1) {
    gear[0] = left ? [left, left.replaceAll("_", " "), note] : null;
    gear[2] = right ? [right, right.replaceAll("_", " "), note] : null;
  }
  const runes = sockets(stage, build, set);
  const [slug, title, desc] = gear[index] ?? gear.find(item => item != null)!;
  return (
    <section id="equipment" className="pcard">
      <h2>
        Equipment <small>Example gear</small>
      </h2>
      {sets[2] || sets[3] ? (
        <div className="weaponTabs" role="group" aria-label="Weapon set">
          {Object.keys(sets)
            .map(Number)
            .map((n) => (
              <button
                key={n}
                aria-pressed={set === n}
                onClick={() => {
                  pick(n);
                  setIndex(n === 1 ? (stage.unarmed ? 7 : 0) : sets[n]![0] ? 0 : 2);
                }}
              >
                Set {n}
              </button>
            ))}
        </div>
      ) : null}
      {set !== 1 && <small className="swapNote">{note}</small>}
      <div className="closet">
        <div className="inventory" id="gear">
          {!gear[2] && (
            <span className="solo">
              {set !== 1
                ? "Unused"
                : stage.unarmed
                  ? "Unarmed"
                  : stage.gear[0]?.[0]?.endsWith("_Trap")
                    ? "Trap"
                    : "Two-handed"}
            </span>
          )}
          {!gear[0] && (
            <span className="solo left">
              {stage.unarmed ? "Unarmed" : "Unused"}
            </span>
          )}
          {gear.map((item, i) => {
            if (!item) return null;
            const [x, y, w, h, slot] = positions[i]!;
            const name = item[1] + " · " + slot;
            return (
              <button
                key={i}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={index === i}
                className="item"
                style={{
                  left: Number(x) / 4.4 + "%",
                  top: Number(y) / 3.62 + "%",
                  width: Number(w) / 4.4 + "%",
                  height: Number(h) / 3.62 + "%",
                }}
                onClick={() => setIndex(i)}
              >
                <Icon id={item[0]!} />
                <span className="runeStack">
                  {runes[i]?.map((k) => (
                    <Icon key={k} id={k} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="details" aria-live="polite">
        <div>
          <b>{title}</b>
          <small>{positions[index]![4]}</small>
          {(set === 1 || ![0, 2].includes(index)) && <p>{desc}</p>}
          {runes[index]?.map((k) => (
            <button
              className="runeLink"
              key={k}
              onClick={() =>
                open({
                  slug: k,
                  title: k
                    .replaceAll("_", " ")
                    .replace("Amanamus", "Amanamu’s"),
                  context: "Socket · " + title,
                  description:
                    k === "Bat_Idol"
                      ? "Helps maintain Blood Stance in the Speed variant."
                      : k === "Desert_Rune"
                        ? "Extra fire damage for the Comet setup if you lack another source."
                        : index === 4 && stage.label === "Speed"
                          ? "Use this with the other listed augment on a two-socket Fallen Formation."
                          : "Optional socket choice. Check your item and level requirements before spending a rune.",
                })
              }
            >
              <Icon id={k} />
              {k.replaceAll("_", " ").replace("Amanamus", "Amanamu’s")}
            </button>
          ))}
        </div>
        <External href={db(slug!)}>PoE2DB</External>
      </div>
    </section>
  );
}
// Character requirements for unmodified gem ranks (PoE2DB level tables).
const thresholds = [
  1, 3, 6, 10, 14, 18, 22, 26, 31, 36, 41, 46, 52, 58, 64, 66, 72, 78, 84, 90,
];
const normal = (s:string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const gemKeys = new Map(Object.entries(gemList).map(([id,v])=>[normal(v[0]!),id]));
function gemKey(name:string) {
  return gemKeys.get(normal(name)) ?? name;
}
function gemName(name:string) {
  return gemList[name]?.[0] ?? name.split("-").map(w=>/^i{1,3}$/.test(w)?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
}
function Skills({ stage, open, build, rows, label }: Props & {rows:string[][] | undefined; label:string}) {
  const range = rows ? label.match(/lvl (\d+)-(\d+)/i) : stage.label.match(/^Lv. (\d+)–(\d+)/);
  const targets: Record<string, number> =
    build.id === "sandblast-master-at-arms" && stage.label === "Endgame"
      ? {
          Sandblast: 20,
          Sand_of_the_Dunes: 20,
          Shroud: 6,
          Engage: 19,
          Eviscerate: 20,
        }
      : build.id === "spark-comet-endgame"
        ? {
            Spark: 20,
            Mana_Tempest: 19,
            Frost_Bomb: 19,
            Cast_on_Elemental_Ailment: 19,
          }
        : stage.label === "Speed"
          ? {
              Cyclone: 20,
              Gladiators_Prowess: 14,
              Engage: 15,
              Herald_of_Blood: 19,
              Intimidate: 17,
            }
          : build.class === "Monk" && stage.label === "Endgame"
            ? {
                Whirling_Assault: 20,
                Trinity: 20,
                Hollow_Focus: 20,
                Charged_Staff: 20,
              }
            : {};

  function detail(slug: string, context: string) {
    const [title, description] = gemList[slug]!;
    open({ slug, title: title!, description: description!, context });
  }
  return (
    <section className="pcard" id="skills">
      <h2>
        Skills &amp; gems <small>{rows ? "Guide links" : "Example links"}</small>
      </h2>
      {(rows ?? stage.skills).map((row, i) => {
        const id = rows ? gemKey(row[0]!) : row[0]!;
        const linked = rows ? row.slice(2).map(gemKey) : row.slice(1);
        const title = gemName(id), level = gemList[id]?.[2];
        const role = rows && row[1] ? row[1] :
          rows && !build.id.includes("cyclone") ? "" : build.id === "sandblast-master-at-arms"
            ? id === "Shroud"
              ? "Set 1"
              : id === "Engage"
                ? "Set 3"
                : "Set 2"
            : build.id === "spark-comet-endgame" &&
                ["Frost_Bomb", "Sigil_of_Power"].includes(id)
              ? "Set 2"
              : stage.pair && ["Engage", "Gladiators_Prowess"].includes(id)
                ? "Set 3"
                : id === "Cyclone"
                  ? "Set 1"
                  : id === "Shroud" && build.id.includes("cyclone")
                    ? "Set 2"
                    : id === "Voltaic_Mark" &&
                        build.id.includes("arrow-endgame")
                      ? "Set 2"
                      : "";
        const min = Number(level);
        const start = range ? Number(range[1]) : min;
        const end = range ? Number(range[2]) : 90;
        const steps = thresholds
          .map((lv, i) => ({ lv, rank: i + 1 }))
          .filter(
            ({ lv, rank }) =>
              lv >= min && lv <= end && (thresholds[rank] ?? 100) > start,
          );
        const fixed = id === "Shroud" && build.id.includes("daggers");
        return (
          <div key={id + i} className={linked.length > 3 ? "pgroup" : "pgroup few"}>
            {gemList[id] ? <button
              className="mainSkill"
              onClick={() => detail(id, "Skill gem · " + role)}
            >
              <Icon id={id + "-skill"} />
              <span>{title}</span>
              <small>{role}</small>
              <Icon id={id} />
            </button> : <div className="mainSkill"><span>{title}</span><small>{role}</small></div>}
            {min > 0 && id !== "Demon_Form" && (
              <details className="ranks">
                <summary>
                  {fixed
                    ? "Keep gem at Lv. 1"
                    : targets[id]
                      ? "Target gem Lv. " + targets[id]
                      : steps.length === 0
                        ? "Unlocks at character Lv. " + min
                        : range
                          ? "Gem Lv. " +
                            steps[0]!.rank +
                            (steps.length > 1 ? " → " + steps.at(-1)!.rank : "")
                          : "Gem progression"}{" "}
                  · {label}
                </summary>
                <p>
                  Minimum character level → gem rank. Upgrade when you have the
                  gem and attributes.
                </p>
                <div>
                  {steps.map(({ lv, rank }) => (
                    <span key={lv}>
                      Lv. {lv} → <b>{rank}</b>
                    </span>
                  ))}
                </div>
                <External href={db(id)}>Level data</External>
              </details>
            )}
            {linked.length > 0 && (
              <div className="slots">
                {linked.map((k,j) => gemList[k] ? (
                  <button
                    key={k+j}
                    onClick={() =>
                      detail(
                        k,
                        (k === "Comet" ? "Triggered by " : "Supports ") + title,
                      )
                    }
                  >
                    <Icon id={k} />
                    {gemList[k]![0]}
                  </button>
                ) : <span className="sourceGem" key={k+j}>{gemName(k)}</span>)}
              </div>
            )}
          </div>
        );
      })}
      {!rows && stage.advice && (
        <div className="guideTip">
          <b>PoE2Index tips</b>
          {stage.advice.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
      )}
    </section>
  );
}
function Tree({build, author, level, tab, href}: {level: number; build: BuildDefinition; tab: string; author: string; href: string}) {
  const cyclone = build.id === "ronarray-cyclone-master-at-arms" && tab === "Lvl 46-65";
  const ref = useRef<HTMLDivElement>(null);
  const [state, set] = useState("idle");
  useEffect(() => {
    const el = ref.current!;
    const ctrl = new AbortController();
    let cleanup: (() => void) | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        set("loading");
        import("./tree")
          .then((m) =>
            m.mountTree(
              el,
              build.class,
              build.ascendancy,
              ctrl.signal,
              build.id,
              level, cyclone,
            ),
          )
          .then((stop) => {
            if (ctrl.signal.aborted) {
              stop?.();
              return;
            }
            cleanup = stop;
            set("ready");
          })
          .catch(() => {
            if (!ctrl.signal.aborted) set("error");
          });
      },
      { rootMargin: "100px" },
    );
    observer.observe(el);
    return () => {
      ctrl.abort();
      observer.disconnect();
      cleanup?.();
    };
  }, [build.class, build.ascendancy, build.id, level, cyclone]);
  return (
    <section id="passive-tree">
      <h2>
        Passive tree <small>{author}</small>
        <External href={href + "#:~:text=Passive%20Tree"}>Author’s planner</External>
      </h2>
      <div className="treeStages" style={{padding:"0 0 10px"}}>
        <strong style={{marginLeft:0}}>
          {cyclone ? "Cyclone · Lv. 46–65 reference" : tab + " · PoE2Index example · Lv. " + level}
        </strong>
        {cyclone && <>
          <span style={{color:"#ff879b"}}>● Set 1 · Damage</span>
          <span style={{color:"#7ac6ff"}}>● Set 3 · Parry</span>
        </>}
      </div>
      <p className="treeHint" style={{marginBottom:12}}>
        {cyclone
          ? "Traced from Ronarray’s Lv. 46–65 screenshot. Colours show visible branches only. For other stages and exact allocations, use the author’s planner."
          : "Illustrative path for this build and level. Check the author’s planner for exact nodes and weapon sets."}
      </p>
        <div id="panel" ref={ref} className="pcard" data-state={state}>
        <div id="scene">
          <canvas aria-label={build.class + " passive tree"} />
          {state !== "ready" && (
            <div className="pload" role="status">
              {state === "error"
                ? "Unable to load the tree. Open the author’s planner above."
                : "Loading passive tree…"}
            </div>
          )}
          <div className="ptools">
            <button id="expand" title="Expand tree" aria-label="Expand tree">
              <Maximize size={16} />
            </button>
          </div>
          <div id="zoom">
            <button aria-label="Zoom in">+</button>
            <button aria-label="Zoom out">−</button>
            <button aria-label="Reset tree">↺</button>
          </div>
          <div id="stops">
            <button>{cyclone ? "All paths" : build.class}</button>
            <button />
            <button />
          </div>
          <div id="tip" hidden />
        </div>
        <div className="pbar" id="info" aria-live="polite">
          <img alt="" />
          <div>
            <b />
            <small />
          </div>
        </div>
      </div>
      {cyclone && <div className="treeStages" aria-label="Allocated points by set">
        <b>Main 37</b><b style={{color:"#ff9494"}}>Set 1 · 16</b><b>Set 2 · 30</b><b style={{color:"#8fcaff"}}>Set 3 · 16</b>
      </div>}
    </section>
  );
}
export function BuildGuide({
  build,
  stages,
}: {
  build: BuildDefinition;
  stages: Stage[];
}) {
  const [name, author] = cardDetails[build.id] ?? [build.name, "Mobalytics"];
  const kind = build.class.toLowerCase();
  const plan: Plan = planners[build.id as keyof typeof planners];
  const { variants } = plan;
  const minLevel = plan.route[0]![0]!;
  const [step, setStep] = useState<number>(plan.initial ?? byLevel(plan, minLevel));
  const current = variants[step]!;
  const [level, setLevel] = useState(current.level);
  const [alternate, switchTo] = useState(false);
  const [detail, show] = useState<Info | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const example = exampleAt(build.id, current, level);
  const active = example == null ? undefined : stages[example];
  const stage = alternate && active?.alternative ? active.alternative : active;
  const href = guideUrl(build.sourceUrl, current.sourceId);
  const rows = snapshots[build.id]?.[current.label];
  function select(index: number, value = variants[index]!.level) {
    setLevel(value);
    setStep(index);
    switchTo(false);
  }
  function open(d: Info) {
    show(d);
    modal.current?.showModal();
  }
  const other =
    build.id === "fubgun-lightning-arrow-leveling"
      ? "endgame"
      : build.id === "fubgun-lightning-arrow-endgame"
        ? "leveling"
        : "";
  return (
    <div className="wrap poe-guide" id="top">
      {[
        "ice-strike-invoker",
        "sandblast-master-at-arms",
        "spark-comet-endgame",
      ].includes(build.id) && (
        <link rel="stylesheet" href="/guides/advanced.css" precedence="guide" />
      )}
      <link rel="stylesheet" href="/guides/common.css" precedence="guide" />
      <link rel="stylesheet" href="/guides/sockets.css" precedence="guide" />
      <link
        rel="stylesheet"
        href={"/guides/" + kind + ".css"}
        precedence="guide"
      />
      <div className="ptrail">
        <Link href="/builds">
          <ChevronLeft size={14} />
          All builds
        </Link>
        <span>/</span>
        {build.class}
        <External href={href}>{author}</External>
      </div>
      <div className="ptitle" id="overview">
        <div>
          <h1>{name}</h1>
          <p>
            {build.ascendancy} · {build.stage}
          </p>
        </div>
        <img
          src={"/images/" + kind + ".webp"}
          alt=""
          width={764}
          height={337}
        />
        <SaveBuild build={build} />
      </div>
      <>
          <div id="stageBar">
            <span>Build stage</span>
            {stage && <div>
              <a href="#equipment">Equipment</a>
              <a href="#skills">Skills &amp; gems</a>
              <a href="#passive-tree">Passive tree</a>
            </div>}
          </div>
          <div id="stages" role="group" aria-label="Build stage">
            {variants.map((s, i) => (
              <button
                key={s.label}
                aria-pressed={i === step}
                onClick={() => {
                  select(i);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="variantSummary" aria-live="polite">
            <b>{current.label}</b>
            <External href={href}>{current.sourceId ? "Open variant" : "Choose this tab in the guide"}</External>
          </div>
          {current.tip && <p className="treeHint">{current.tip}</p>}
          {stage && <>
          <div className="guidebox">
            <div className="lead">
              <Icon id={stage.skills[0]![0] + "-skill"} />
              <div aria-live="polite">
                <strong>{current.tip ? "Example equipment" : stage.title}</strong>
                <p>{current.tip ? "Based on " + stage.label + " gear. See the guide for exact items." : stage.tip}</p>
              </div>
              {active?.alternative && (
                <div className="switch">
                  <button
                    aria-pressed={!alternate}
                    onClick={() => switchTo(false)}
                  >
                    Cyclone gear
                  </button>
                  <button
                    aria-pressed={alternate}
                    onClick={() => switchTo(true)}
                  >
                    Charged Slash gear
                  </button>
                </div>
              )}
            </div>
            {!current.tip && <details>
              <summary>{author}’s notes · Summary</summary>
              <p>{stage.note}</p>
              <External href={href}>
                Read the original guide
              </External>
            </details>}
          </div>
          <div className="pcolumns">
            <Gear
              key={"gear" + step + "-" + example + String(alternate)}
              stage={stage}
              open={open}
              build={build}
            />
            <Skills
              key={"skills" + step + "-" + example + String(alternate)}
              rows={rows}
              label={current.label}
              build={build}
              stage={stage}
              open={open}
            />
          </div>
          <div className="pcredit">
            PoE2Index examples based on {author}’s guide. PoE2Index socket
            examples · Choose armour runes to fill missing resistances. Check
            level, attributes and sockets before switching.
            {other && (
              <Link href={"/builds/fubgun-lightning-arrow-" + other}>
                Open {other} guide →
              </Link>
            )}
          </div>
          </>}
        </>
      <div className="treeStages">
        <label>Character level
          <select value={level} onChange={e=>{
            const value = Number(e.target.value);
            const next = byLevel(plan,value);
            select(next,value);
          }}>
            {Array.from({length:101-minLevel},(_,i)=><option key={i} value={minLevel+i}>{minLevel+i}</option>)}
          </select>
        </label>
        <label>Build stage
          <select value={step} onChange={e=>select(Number(e.target.value))}>
            {variants.map((s,i)=><option key={s.label} value={i}>{s.label}</option>)}
          </select>
        </label>
      </div>
      <p className="treeHint">Level suggests a stage. Select swaps and investment variants manually. {plan.note}</p>
      {stage && <Tree key={step+"-"+level} level={level} build={build} tab={current.label} href={href} author={author} />}
      <div className="pnotes">
        <details>
          <summary>All stages · {name}</summary>
          {variants.map((v, i) => (
            <p key={v.label}>
              <a href="#stageBar" onClick={() => select(i)}>{v.label}</a>
              <br />
              {v.tip ?? stages[v.example ?? -1]?.tip}
            </p>
          ))}
        </details>
        <details>
          <summary>Build cost &amp; budget</summary>
          <BuildCost build={build} detail />
        </details>
        <details id="how-it-plays">
          <summary>How it plays</summary>
          <p>{build.summary}</p>
          <p>{build.gameplay}</p>
        </details>
        <details id="strengths">
          <summary>Strengths {build.weaknesses && "& limitations"}</summary>
          <ul>
            {build.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          {build.weaknesses?.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </details>
        <details id="variants">
          <summary>Gear priorities &amp; upgrades</summary>
          {build.variants?.map((v) => (
            <p key={v.name}>
              <b>{v.name}</b> {v.description}
            </p>
          ))}
          <ul>
            {build.gearPriorities.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p>
            <b>Core setup</b> ·{" "}
            {build.coreRequiredItems.map((x) => x.name).join(" · ")}
          </p>
          <p>
            <b>Optional upgrades</b> ·{" "}
            {build.optionalUpgrades.map((x) => x.name).join(" · ")}
          </p>
        </details>
        <details id="quest-rewards">
          <summary>Quest rewards, Q&amp;A and updates</summary>
          {build.questRewards?.map((t) => (
            <p key={t}>{t}</p>
          ))}
          <div id="qa">
            {build.faq?.map((x) => (
              <p key={x.question}>
                <b>{x.question}</b> {x.answer}
              </p>
            ))}
          </div>
          <div id="changelog">
            {build.changelog?.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
          <div id="comments">
            <External href={build.sourceUrl}>
              See quest choices, updates and comments on Mobalytics
            </External>
          </div>
        </details>
      </div>
      <div className="pcredit">
        <a href="/guides/tree/NOTICE.txt" target="_blank" rel="noopener">
          Path of Building · PoE2DB · Art © Grinding Gear Games
        </a>
        <a href="#top">Back to top ↑</a>
      </div>
      <dialog
        ref={modal}
        aria-labelledby="gem-title"
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close();
        }}
      >
        {detail && (
          <div>
            <button aria-label="Close" onClick={() => modal.current?.close()}>
              <X size={20} />
            </button>
            <div className="caption">
              <Icon id={detail.slug} />
              <div>
                <b id="gem-title">{detail.title}</b>
                <small>{detail.context}</small>
              </div>
            </div>
            <p>{detail.description}</p>
            <External href={db(detail.slug)}>View on PoE2DB</External>
          </div>
        )}
      </dialog>
    </div>
  );
}
