export type Spending = 0 | 1 | 2 | 3;
export type ClearSpeed = 0 | 1 | 2;
export type FarmGoal = "progression" | "currency" | "variety";
export type Mechanic = "atlas" | "essence" | "expedition" | "abyss" | "breach" | "ritual" | "delirium";
export type FarmProfile = {
  tier: number;
  spending: Spending;
  clear: ClearSpeed;
  goal: FarmGoal;
  available?: readonly Mechanic[];
  ownedAlchemy?: boolean;
  ownedLogbooks?: boolean;
};
export type Strategy = {
  id: string;
  name: string;
  summary: string;
  mechanic: Mechanic;
  minTier: number;
  comfort: ClearSpeed;
  spending: Spending;
  setup: string;
  difficulty: "Easy" | "Moderate" | "Hard";
  goals: readonly FarmGoal[];
  requirements: string;
  steps: readonly string[];
  loot: readonly string[];
  keep: string;
  warning: string;
  source: { label: string; url: string };
};

const atlasSource = { label: "Atlas progression tips (1.0)", url: "https://poexile.com/news/2026-12-12-maxroll-atlas-tips/" };
const currencySource = { label: "Currency farming guide (1.0.1)", url: "https://allthings.how/path-of-exile-2-currency-farming/" };
const expeditionSource = { label: "Grand Expedition logbook guide", url: "https://exile.codex-wiki.com/learn/expedition-logbook-farming/" };
const strategySource = { label: "Atlas setup by mechanic (1.0)", url: "https://brandon-van-zyl.github.io/poe2-crafting-guide/endgame/strategies/" };

export const strategies: readonly Strategy[] = [
  {
    id: "atlas-progression", name: "Atlas progression & waystone sustain", summary: "Climb map tiers and build a sustainable waystone pool before investing in a mechanic.",
    mechanic: "atlas", minTier: 1, comfort: 0, spending: 0, setup: "Owned waystones", difficulty: "Easy", goals: ["progression", "currency"],
    requirements: "Access to the Atlas and at least one usable waystone.",
    steps: [
      "Use your lower-tier waystones to reach useful objectives. Choose Powerful Map Boss nodes you can actually defeat; these are an important source of higher-tier waystones.",
      "Use the highest tier you can complete reliably on progression maps. If deaths are common, drop a tier and avoid dangerous modifiers.",
      "Use the Reforging Bench to combine three spare waystones of the same tier into the next tier when needed. Keep enough maps to continue playing.",
      "Spend early Atlas points on map sustain and helpful encounters or shrine benefits before increasing monster difficulty.",
    ],
    loot: ["Waystones", "Currency", "Useful rare gear"],
    keep: "Keep usable higher-tier maps, upgrades and crafting materials. Sell surplus maps only after your pool is stable.",
    warning: "Do not buy expensive tablets or sacrifice your last good waystone to chase a higher tier.",
    source: atlasSource,
  },
  {
    id: "self-sustain", name: "Self-sustaining mapping", summary: "Run safe maps from your stash and collect repeatable rewards without new purchases.",
    mechanic: "atlas", minTier: 1, comfort: 0, spending: 0, setup: "Owned waystones", difficulty: "Easy", goals: ["currency", "variety", "progression"],
    requirements: "Waystones already in your stash. No purchased consumables required.",
    steps: [
      "Pick a comfortable tier and path toward maps with worthwhile visible encounters or objectives.",
      "Run normal or safely rolled magic waystones. Use owned Transmutation and Augmentation Orbs only when the result is manageable.",
      "Complete maps rather than spending long periods on dangerous rares or low-value detours. Use the loot filter and stash currency between runs.",
      "After a small batch, count usable waystones and tradeable drops. If the pool is shrinking, switch to progression and map sustain.",
    ],
    loot: ["Exalted Orbs", "Other currency", "Waystones", "Rare gear"],
    keep: "Keep currency for gearing and map sustain; price-check valuable bases and excess materials.",
    warning: "No purchases does not mean zero economic cost: an owned waystone or orb could have been sold.",
    source: atlasSource,
  },
  {
    id: "essence", name: "Essence farming", summary: "Collect crafting materials from natural Essence encounters without needing a tablet.",
    mechanic: "essence", minTier: 1, comfort: 1, spending: 0, setup: "Natural encounters", difficulty: "Moderate", goals: ["currency", "variety"],
    requirements: "An available Essence encounter and enough single-target damage to kill the imprisoned rare monster.",
    steps: [
      "Look for Essence monsters in maps you already intend to run; start without purchasing a specialised setup.",
      "Inspect the map modifiers and the imprisoned monster. Release it only if you can survive the fight.",
      "Collect the Essences, then price-check them individually or in batches. Keep those useful for your own gear.",
    ],
    loot: ["Essences", "Greater Essences when available", "Other currency"],
    keep: "Keep useful crafting Essences; trade the remainder according to current market demand.",
    warning: "The rare monster can be far tougher than ordinary packs. Skip it if you struggle with map bosses.",
    source: currencySource,
  },
  {
    id: "alch-and-go", name: "Alch & Go", summary: "Increase map rewards with simple crafting supplies once ordinary mapping feels comfortable.",
    mechanic: "atlas", minTier: 1, comfort: 1, spending: 1, setup: "Basic crafting orbs", difficulty: "Moderate", goals: ["currency", "progression"],
    requirements: "Usable waystones and spare Orbs of Alchemy (or already suitable rare waystones). Buying supplies is optional.",
    steps: [
      "Choose a map tier where you rarely die. Turn a normal waystone rare with an Orb of Alchemy only when you can afford to use it.",
      "Read the resulting modifiers before entering; put aside combinations your build cannot safely handle.",
      "Clear maps consistently and focus on useful objectives. Compare a batch against your normal maps, counting the orbs used as part of the cost.",
    ],
    loot: ["Currency", "Waystones", "Rare and unique items"],
    keep: "Keep maps and upgrades; sell tradeable drops instead of valuing every rare as a guaranteed sale.",
    warning: "A rare waystone can reduce net returns if it makes the run much slower or causes a death.",
    source: atlasSource,
  },
  {
    id: "expedition", name: "Expedition & logbook farming", summary: "Target currency and logbook rewards in regular Expeditions; scale with owned tablets later.",
    mechanic: "expedition", minTier: 1, comfort: 1, spending: 0, setup: "Natural encounters", difficulty: "Moderate", goals: ["currency", "variety"],
    requirements: "Expedition unlocked and an available encounter. Tablets can add encounters, but are not required for a natural one.",
    steps: [
      "Start with ordinary Expedition encounters on your route. Read remnant modifiers before placing explosives.",
      "Prioritise valuable currency markers and Runic Monster markers; avoid immunity to your damage type and other dangerous modifiers.",
      "Collect logbooks and useful materials. Sell logbooks for predictable income or use them once you understand the Grand Expedition loop.",
    ],
    loot: ["Expedition Logbooks", "Currency", "Expedition materials"],
    keep: "Decide whether to sell a logbook or run it by comparing its current price and the time needed.",
    warning: "Remnant effects compound; a dangerous chain can ruin an otherwise easy encounter.",
    source: { label: "Starter Expedition guide (1.0)", url: "https://exile.codex-wiki.com/guides/melhor-farm-inicial-da-1-0-grand-expedition-guia-completo/" },
  },
  {
    id: "grand-expedition", name: "Grand Expedition — chest route", summary: "A lower-complexity logbook route focused on chests rather than heavily chained remnants.",
    mechanic: "expedition", minTier: 6, comfort: 1, spending: 2, setup: "Logbooks (tablets optional)", difficulty: "Moderate", goals: ["currency"],
    requirements: "Grand Expedition access and logbooks; use spare waystones and simple relevant tablets if available. The suggested tier is a readiness guide, not an unlock rule.",
    steps: [
      "Use a logbook to locate Grand Expedition content and plan a short route between available sites.",
      "Choose a tier you can clear, ideally T15 once ready. Inspect the dig site and focus your explosive coverage on currency chests.",
      "Avoid unnecessary remnant chains while learning the route. Refill logbooks in ordinary Expeditions between sites or sell the drops.",
      "Record logbook and tablet costs, travel time and actual sales before scaling the setup.",
    ],
    loot: ["Currency chests", "Tradeable drops", "Useful waystones"],
    keep: "Count logbooks and tablets at their current market value, including those you already own.",
    warning: "Chest-focused runs are not the same as high-difficulty Verisium Remnant chains. Loot varies by area and patch.",
    source: expeditionSource,
  },
  {
    id: "abyss", name: "Abyss farming", summary: "Use available Abyss encounters to gather currency and occasional valuable Abyssal rewards.",
    mechanic: "abyss", minTier: 1, comfort: 1, spending: 0, setup: "Natural encounters", difficulty: "Moderate", goals: ["currency", "variety"],
    requirements: "An accessible Abyss encounter and a build that handles rare monsters. Abyss tablets are optional when starting.",
    steps: [
      "Follow the Abyss cracks and clear each wave at a comfortable tier.",
      "Enter Abyssal Depths when available and safe. Price-check Abyssal Omens and other tradeable rewards.",
      "Once you finish consistently, invest Atlas points in the mechanic and test owned or inexpensive tablets before buying a stronger setup.",
    ],
    loot: ["Abyssal Omens", "Abyssal rewards", "Currency"],
    keep: "Sell valuable rewards you do not need; compare reliable currency drops independently from rare jackpots.",
    warning: "Valuable Omens are uncommon and inconsistent. Do not treat a creator's best run as expected income.",
    source: { label: "Ronarray — Abyss strategy and player discussion (1.0)", url: "https://www.youtube.com/watch?v=V5aldzG2DGE" },
  },
  {
    id: "breach", name: "Breach farming", summary: "A density-heavy farm for builds that rapidly clear groups and survive sustained combat.",
    mechanic: "breach", minTier: 1, comfort: 2, spending: 0, setup: "Natural encounters", difficulty: "Hard", goals: ["currency", "variety"],
    requirements: "Accessible Breach content and strong area clear. Start with natural encounters rather than buying tablets.",
    steps: [
      "Open available Breaches on maps you can clear quickly, and stay mobile as packs spawn.",
      "Collect Wombgifts and other Breach rewards. Compare selling unopened Wombgifts with the value of processing them through the Genesis Tree.",
      "Only after consistent clears, test a small batch with relevant tablets and mechanic passives.",
    ],
    loot: ["Wombgifts", "Breach rewards", "Catalysts through the Genesis Tree"],
    keep: "Trade surplus Wombgifts or processed rewards after comparing input value.",
    warning: "Slow clear speed or frequent deaths makes this a poor choice even if the rewards look valuable.",
    source: strategySource,
  },
  {
    id: "ritual", name: "Ritual farming", summary: "Complete altars and spend Tribute on worthwhile rewards instead of betting on one rare unique.",
    mechanic: "ritual", minTier: 1, comfort: 1, spending: 0, setup: "Natural encounters", difficulty: "Moderate", goals: ["currency", "variety"],
    requirements: "Accessible Rituals and enough sustained damage/defence to fight within an altar's area.",
    steps: [
      "Complete the remaining Ritual altars before spending Tribute when possible.",
      "Check the Favours window for tradeable Omens, currency or valuable items; compare their market value before choosing.",
      "Use defer or reroll options only when they are available and the Tribute trade-off is worthwhile. Track results without counting an unobserved jackpot.",
    ],
    loot: ["Omens", "Currency", "Valuable ritual rewards"],
    keep: "Prefer usable or tradeable rewards over an item whose value you have not checked.",
    warning: "Ritual can become unprofitable when fights or reward decisions take too long. Rare rewards are not assured.",
    source: currencySource,
  },
  {
    id: "delirium", name: "Delirium farming", summary: "Follow the fog for tradeable rewards on a fast, durable build.",
    mechanic: "delirium", minTier: 6, comfort: 2, spending: 0, setup: "Natural encounters", difficulty: "Hard", goals: ["currency", "variety"],
    requirements: "Accessible Delirium content and strong clear speed. Higher suggested tier reflects readiness, not a required unlock.",
    steps: [
      "Start with an available Delirium encounter at a tier where you finish maps reliably.",
      "Keep up with the fog, prioritise packs you can kill efficiently and collect rewards as they appear.",
      "Compare selling Liquid Emotions and Simulacrum Splinters with saving them for your own use. Add tablet difficulty only after consistent clears.",
    ],
    loot: ["Liquid Emotions", "Simulacrum Splinters", "Currency"],
    keep: "Keep rewards intended for your build; sell the rest at current prices.",
    warning: "Do not chase extra fog difficulty when clear speed or survival falls off.",
    source: currencySource,
  },
  {
    id: "juiced-expedition", name: "Juiced Grand Expedition", summary: "Advanced Verisium Remnant chains for proven high-tier builds, after measuring a cheaper setup.",
    mechanic: "expedition", minTier: 15, comfort: 2, spending: 3, setup: "Advanced tablets & logbooks", difficulty: "Hard", goals: ["currency"],
    requirements: "Reliable T15 clears, Grand Expedition progression, relevant passives and a repeatable logbook/tablet supply.",
    steps: [
      "Measure a cheaper chest-focused setup first. Use the league's current tablet and logbook prices to set a spending limit.",
      "Increase runic modifiers and remnant chains gradually; avoid modifiers that counter your build.",
      "Track all consumables, failed runs, travel and selling time. Do not buy expensive tablets unless the cheaper sample supports it.",
      "Downgrade when deaths or slow clears erase the extra value.",
    ],
    loot: ["Currency", "Verisium Remnant rewards", "Tradeable high-tier gear"],
    keep: "Use actual sale values and conservative prices; exclude unsold or hypothetical jackpot drops from realised returns.",
    warning: "This is not a beginner farm. One large rare drop cannot establish a reliable profit rate.",
    source: { label: "Advanced Expedition setup (1.0)", url: "https://exile.codex-wiki.com/guides/complete-expedition-endgame-farming-guide-in-path-of-exile/" },
  },
];

// Suggested readiness, not official unlock thresholds. Spending is a cap on additional
// purchases; no-purchase strategies can still use supplies the player already owns.
export function recommend(profile: FarmProfile): Strategy[] {
  const candidates = strategies.filter(s => s.minTier <= profile.tier &&
    s.comfort <= profile.clear && (s.spending <= profile.spending ||
      (s.id === "alch-and-go" && profile.ownedAlchemy) ||
      (s.id === "grand-expedition" && profile.ownedLogbooks)) &&
    (s.mechanic === "atlas" || profile.available === undefined || profile.available.includes(s.mechanic)));
  const score = (s: Strategy) => {
    if (profile.goal === "progression") {
      return s.id === "atlas-progression" ? 100 : s.id === "self-sustain" ? 80 : s.id === "alch-and-go" ? 70 : s.goals.includes("progression") ? 50 : 10;
    }
    if (profile.clear === 0) return s.id === "self-sustain" ? 100 : 80;
    const fit = s.goals.includes(profile.goal) ? 40 : 0;
    // Prefer a repeatable, inexpensive starting point. Higher budget alone never boosts rank.
    const readiness = s.comfort === profile.clear ? 5 : 0;
    const early = profile.tier <= 5 && s.mechanic === "atlas" ? 12 : 0;
    const diversity = profile.goal === "variety" && s.mechanic !== "atlas" ? 10 : 0;
    const safer = s.spending === 0 ? 8 : s.spending === 1 ? 4 : 0;
    return fit + readiness + early + diversity + safer;
  };
  return candidates.sort((a, b) => score(b) - score(a));
}
