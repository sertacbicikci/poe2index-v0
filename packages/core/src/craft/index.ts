import mods from "../data/mods.json";
import type { ParsedItem } from "../types";
export interface ModDefinition { id: string; itemClass: string; name: string; side: "prefix" | "suffix"; tags: string[]; minItemLevel: number; tierMin: number; tierMax: number; weight: number; }
export type CraftVerdict = "CRAFT_IT" | "GAMBLE_ONLY" | "STOP";
export interface CraftEvaluation { eligible: ModDefinition[]; desirable: ModDefinition[]; hitProbability: number; nextStep: "Exalt" | "Essence" | "Omen" | "Stop"; verdict: CraftVerdict; summary: string; }
export function evaluateCraft(item: ParsedItem): CraftEvaluation {
  const available = (mods as ModDefinition[]).filter((mod) => mod.itemClass === item.itemClass && item.itemLevel >= mod.minItemLevel && (mod.side === "prefix" ? item.openPrefixes > 0 : item.openSuffixes > 0));
  const desirable = available.filter((mod) => mod.tags.some((tag) => ["life", "damage", "speed", "resistance", "critical"].includes(tag))).sort((a, b) => b.weight - a.weight).slice(0, 5);
  const allWeight = available.reduce((sum, mod) => sum + mod.weight, 0);
  const hitWeight = desirable.reduce((sum, mod) => sum + mod.weight, 0);
  const hitProbability = allWeight ? Math.round(hitWeight / allWeight * 1000) / 10 : 0;
  const verdict: CraftVerdict = item.corrupted || available.length === 0 ? "STOP" : hitProbability >= 55 ? "CRAFT_IT" : hitProbability >= 25 ? "GAMBLE_ONLY" : "STOP";
  const nextStep = verdict === "CRAFT_IT" ? (item.itemLevel >= 78 ? "Omen" : "Exalt") : verdict === "GAMBLE_ONLY" ? "Essence" : "Stop";
  const summary = verdict === "CRAFT_IT" ? "Good base: " + hitProbability + "% chance to hit a useful mod. Add a " + nextStep.toLowerCase() + " and reassess." : verdict === "GAMBLE_ONLY" ? "The base has a " + hitProbability + "% useful-hit chance. Only continue if you can accept a miss." : "A reroll is unlikely to improve this base. Keep it as-is or stop crafting here.";
  return { eligible: available, desirable, hitProbability, nextStep, verdict, summary };
}
