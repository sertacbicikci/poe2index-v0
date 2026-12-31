"use client";
import { useEffect, useRef, useState } from "react";
import type { BuildDefinition } from "@poe2/core";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, Maximize, X } from "lucide-react";
import { cardDetails } from "../build-library";
import { BuildCost } from "../prices";
import { SaveBuild } from "../saved-builds";
import positions from "./positions.json";
import gems from "./gems.json";

export type Stage = {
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
function Gear({
  stage,
  open,
  cyclone,
}: {
  stage: Stage;
  open: (x: Info) => void;
  cyclone: boolean;
}) {
  const [index, setIndex] = useState(
    stage.unarmed ? 7 : stage.label === "Speed" ? 4 : 0,
  );
  const [slug, title, desc] = stage.gear[index]!;
  return (
    <section id="equipment" className="pcard">
      <h2>
        Equipment{" "}
        <span className="pairbox">
          <small>Example gear</small>
          {stage.pair && (
            <button
              id="pair"
              onClick={() =>
                open({
                  slug: "Greentusk",
                  title: cyclone ? "Greentusk ×2" : "Greentusk",
                  context: cyclone ? "Weapon set 3" : "Weapon swap",
                  description: cyclone
                    ? "Equip a pair in set 3 for Engage and Gladiator’s Prowess. Keep Cyclone on your main set."
                    : "Use Engage with Greentusk to generate Frenzy Charges before switching back to your damage sword.",
                })
              }
            >
              <Icon id="Greentusk" />
              {cyclone ? "Set 3 · Greentusk ×2" : "Greentusk"}
            </button>
          )}
        </span>
      </h2>
      <div className="closet">
        <div className="inventory" id="gear">
          {!stage.gear[2] && (
            <span className="solo">
              {stage.unarmed
                ? "Unarmed"
                : stage.gear[0]?.[0]?.endsWith("_Trap")
                  ? "Trap"
                  : "Two-handed"}
            </span>
          )}
          {stage.unarmed && <span className="solo left">Unarmed</span>}
          {stage.gear.map((item, i) => {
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
              </button>
            );
          })}
        </div>
      </div>
      <div className="details" aria-live="polite">
        <div>
          <b>{title}</b>
          <small>{positions[index]![4]}</small>
          <p>{desc}</p>
        </div>
        <External href={db(slug!)}>PoE2DB</External>
      </div>
    </section>
  );
}
function Skills({ stage, open }: { stage: Stage; open: (x: Info) => void }) {
  function detail(slug: string, context: string) {
    const [title, description] = gemList[slug]!;
    open({ slug, title: title!, description: description!, context });
  }
  return (
    <section className="pcard" id="skills">
      <h2>
        Skills &amp; gems <small>Suggested links</small>
      </h2>
      {stage.skills.map(([key, ...linked], i) => {
        const id = key!,
          [title, , level] = gemList[id]!;
        const role =
          stage.pair && id === "Engage"
            ? "Weapon swap"
            : id === "Gladiators_Prowess"
              ? "Set 3"
              : id === "Cyclone"
                ? "Set 1"
                : level
                  ? "From Lv. " + level
                  : "";
        return (
          <div key={id} className={linked.length > 3 ? "pgroup" : "pgroup few"}>
            <button
              className="mainSkill"
              onClick={() => detail(id, "Skill gem · " + role)}
            >
              <Icon id={id + "-skill"} />
              <span>{title}</span>
              <small>{role}</small>
              <Icon id={id} />
            </button>
            {linked.length > 0 && (
              <div className="slots">
                {linked.map((k) => (
                  <button
                    key={k}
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
                ))}
              </div>
            )}
          </div>
        );
      })}
      {stage.advice && (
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
function Tree({ build }: { build: BuildDefinition }) {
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
            m.mountTree(el, build.class, build.ascendancy, ctrl.signal),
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
  }, [build.class, build.ascendancy]);
  return (
    <section id="passive-tree">
      <h2>
        Passive tree <small>Example route · All stages</small>
        <External href={build.sourceUrl}>Author’s planner</External>
      </h2>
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
            <button>{build.class}</button>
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
  const cyclone = build.id === "ronarray-cyclone-master-at-arms";
  const [step, select] = useState(0),
    [alternate, switchTo] = useState(false);
  const [detail, show] = useState<Info | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const active = stages[step],
    stage = alternate && active?.alternative ? active.alternative : active;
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
      <link rel="stylesheet" href="/guides/common.css" precedence="guide" />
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
        <External href={build.sourceUrl}>{author}</External>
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
      {stage && (
        <>
          <div id="stageBar">
            <span>Build stage</span>
            <div>
              <a href="#equipment">Equipment</a>
              <a href="#skills">Skills &amp; gems</a>
              <a href="#passive-tree">Passive tree</a>
            </div>
          </div>
          <div id="stages" role="group" aria-label="Build stage">
            {stages.map((s, i) => (
              <button
                key={s.label}
                aria-pressed={i === step}
                onClick={() => {
                  select(i);
                  switchTo(false);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="guidebox">
            <div className="lead">
              <Icon id={stage.skills[0]![0] + "-skill"} />
              <div aria-live="polite">
                <strong>{stage.title}</strong>
                <p>{stage.tip}</p>
              </div>
              {active?.alternative && (
                <div className="switch">
                  <button
                    aria-pressed={!alternate}
                    onClick={() => switchTo(false)}
                  >
                    Cyclone
                  </button>
                  <button
                    aria-pressed={alternate}
                    onClick={() => switchTo(true)}
                  >
                    Charged Slash
                  </button>
                </div>
              )}
            </div>
            <details>
              <summary>{author}’s notes · Summary</summary>
              <p>{stage.note}</p>
              <External href={build.sourceUrl}>
                Read the original guide
              </External>
            </details>
          </div>
          <div className="pcolumns">
            <Gear
              key={step + String(alternate)}
              stage={stage}
              open={open}
              cyclone={cyclone}
            />
            <Skills stage={stage} open={open} />
          </div>
          <div className="pcredit">
            PoE2Index examples based on {author}’s guide. Check level,
            attributes and sockets before switching.
            {other && (
              <Link href={"/builds/fubgun-lightning-arrow-" + other}>
                Open {other} guide →
              </Link>
            )}
          </div>
        </>
      )}
      <Tree build={build} />
      <div className="pnotes">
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
