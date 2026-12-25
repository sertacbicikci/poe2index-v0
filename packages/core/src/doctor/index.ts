export type ContentTier = "Campaign" | "Early Maps" | "Endgame Pinnacles";
export interface GearSlot { slot: string; priority: number; summary: string; }
export interface CharacterInput { level: number; contentTier: ContentTier; life: number; es: number; armour: number; evasion: number; fireRes: number; coldRes: number; lightningRes: number; chaosRes: number; mainDps: number; gearSlots: GearSlot[]; }
export type Severity = "CRITICAL" | "HIGH" | "MEDIUM";
export interface DiagnosticIssue { id: string; severity: Severity; title: string; detail: string; upgradeFilter: string; scoreCost: number; }
export interface CharacterReport { score: number; survivability: number; damage: number; gearReadiness: number; topFixes: DiagnosticIssue[]; secondaryIssues: DiagnosticIssue[]; weakestSlot: GearSlot | null; }
export const characterPresets: { id: string; label: string; data: CharacterInput }[] = [
  { id: "t5", label: "Dying in T5 Maps", data: { level: 76, contentTier: "Early Maps", life: 1450, es: 0, armour: 900, evasion: 700, fireRes: 42, coldRes: 65, lightningRes: 28, chaosRes: -20, mainDps: 28000, gearSlots: [{ slot: "Body Armour", priority: 8, summary: "Low life and evasion" }, { slot: "Rings", priority: 14, summary: "Two uncapped resistances" }] } },
  { id: "ranger", label: "Low Boss DPS Ranger", data: { level: 88, contentTier: "Endgame Pinnacles", life: 3100, es: 0, armour: 600, evasion: 9200, fireRes: 75, coldRes: 75, lightningRes: 75, chaosRes: 12, mainDps: 95000, gearSlots: [{ slot: "Bow", priority: 10, summary: "Low added damage and attack speed" }, { slot: "Amulet", priority: 6, summary: "Missing skill levels" }] } },
  { id: "chaos", label: "Chaos Damage Victim", data: { level: 82, contentTier: "Early Maps", life: 2400, es: 180, armour: 2200, evasion: 1800, fireRes: 75, coldRes: 68, lightningRes: 75, chaosRes: -35, mainDps: 52000, gearSlots: [{ slot: "Amulet", priority: 18, summary: "No chaos resistance" }, { slot: "Boots", priority: 12, summary: "Movement speed and life are low" }] } },
];
export function parseCharacterText(text: string): Partial<CharacterInput> {
  try {
    const jsonStart = text.indexOf("{"); const jsonEnd = text.lastIndexOf("}");
    if (jsonStart >= 0 && jsonEnd > jsonStart) return JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as Partial<CharacterInput>;
    const read = (key: string) => Number(text.match(new RegExp("\\b" + key + "\\s*=\\s*[\\\"']?(-?\\d+)", "i"))?.[1] ?? text.match(new RegExp("\\b" + key + "\\s*[:=]\\s*(-?\\d+)", "i"))?.[1] ?? 0);
    const res = (key: string) => Number(text.match(new RegExp("\\b" + key + "Res\\s*=\\s*[\\\"']?(-?\\d+)", "i"))?.[1] ?? text.match(new RegExp("\\b" + key + "Res\\s*[:=]\\s*(-?\\d+)", "i"))?.[1] ?? 0);
    return { level: read("level"), life: read("life"), es: read("es"), armour: read("armour"), evasion: read("evasion"), fireRes: res("fire"), coldRes: res("cold"), lightningRes: res("lightning"), chaosRes: res("chaos"), mainDps: read("dps") };
  } catch { return {}; }
}
const targetLife = (level: number, tier: ContentTier) => Math.max(700, level * (tier === "Endgame Pinnacles" ? 58 : tier === "Early Maps" ? 45 : 30));
export function diagnoseCharacter(input: CharacterInput): CharacterReport {
  const issues: DiagnosticIssue[] = [];
  for (const [key, label] of [["fireRes", "Fire"], ["coldRes", "Cold"], ["lightningRes", "Lightning"]] as const) if (input[key] < 75) issues.push({ id: key, severity: input[key] < 50 ? "CRITICAL" : "HIGH", title: label + " resistance is uncapped", detail: "Current " + input[key] + "%; reach 75% before pushing this content.", upgradeFilter: "pseudo.pseudo_total_elemental_resistance >= " + Math.max(0, 75 - input[key]), scoreCost: input[key] < 50 ? 22 : 14 });
  if (input.chaosRes < 0) issues.push({ id: "chaos", severity: input.chaosRes < -20 ? "CRITICAL" : "HIGH", title: "Chaos resistance is below zero", detail: "Chaos hits are amplified. Aim for at least 0% in maps.", upgradeFilter: "pseudo.pseudo_chaos_resistance >= " + Math.abs(input.chaosRes), scoreCost: 18 });
  if (input.life < targetLife(input.level, input.contentTier)) issues.push({ id: "life", severity: input.life < targetLife(input.level, input.contentTier) * 0.65 ? "CRITICAL" : "HIGH", title: "Life pool is low for this content", detail: input.life + " life; a rough target is " + targetLife(input.level, input.contentTier) + ".", upgradeFilter: "pseudo.pseudo_total_life >= " + Math.max(0, targetLife(input.level, input.contentTier) - input.life), scoreCost: 17 });
  if (input.armour + input.evasion + input.es < 1500) issues.push({ id: "layers", severity: "MEDIUM", title: "Add a second defence layer", detail: "Your combined armour, evasion, and energy shield are low.", upgradeFilter: "pseudo.pseudo_total_armour >= 1500", scoreCost: 9 });
  const dpsTarget = input.contentTier === "Endgame Pinnacles" ? 250000 : input.contentTier === "Early Maps" ? 60000 : 18000;
  if (input.mainDps < dpsTarget) issues.push({ id: "dps", severity: input.mainDps < dpsTarget * 0.5 ? "HIGH" : "MEDIUM", title: "Main skill damage is behind", detail: input.mainDps.toLocaleString() + " DPS; aim near " + dpsTarget.toLocaleString() + " for " + input.contentTier + ".", upgradeFilter: "pseudo.pseudo_damage_per_second >= " + dpsTarget, scoreCost: 14 });
  const weakestSlot = [...input.gearSlots].sort((a, b) => b.priority - a.priority)[0] ?? null;
  if (weakestSlot) issues.push({ id: "slot-" + weakestSlot.slot, severity: "MEDIUM", title: "Review " + weakestSlot.slot, detail: weakestSlot.summary + ". Highest priority gear slot to review.", upgradeFilter: "slot=" + weakestSlot.slot.toLowerCase().replaceAll(" ", "_"), scoreCost: 8 });
  const rank: Record<Severity, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2 };
  issues.sort((a, b) => rank[a.severity] - rank[b.severity] || b.scoreCost - a.scoreCost);
  const topFixes = issues.slice(0, 3); const secondaryIssues = issues.slice(3);
  const survivability = Math.max(0, 100 - issues.filter((i) => i.id !== "dps" && !i.id.startsWith("slot-")).reduce((s, i) => s + i.scoreCost, 0));
  const damage = Math.max(0, 100 - issues.filter((i) => i.id === "dps").reduce((s, i) => s + i.scoreCost, 0));
  const gearReadiness = Math.max(0, 100 - issues.filter((i) => i.id.startsWith("slot-")).reduce((s, i) => s + i.scoreCost, 0));
  return { score: Math.round((survivability * 0.5 + damage * 0.3 + gearReadiness * 0.2)), survivability, damage, gearReadiness, topFixes, secondaryIssues, weakestSlot };
}
