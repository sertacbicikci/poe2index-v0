import type { ItemMod, ParsedItem } from "../types";
function classifyMod(text: string): ItemMod["side"] {
  const s = text.toLowerCase();
  if (/resistance|speed|accuracy|critical|mana regeneration|spirit|attribute|strength|dexterity|intelligence|ailment|movement speed|life regeneration/.test(s)) return "suffix";
  return "prefix";
}
export function parseClipboardItem(rawText: string): ParsedItem {
  const raw = rawText.trim();
  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const value = (prefix: string) => lines.find((line) => line.toLowerCase().startsWith(prefix.toLowerCase()))?.slice(prefix.length).trim();
  const itemClass = value("Item Class:") ?? "Unknown";
  const rarityValue = value("Rarity:") ?? "Normal";
  const rarity = (["Normal", "Magic", "Rare", "Unique"] as const).find((r) => rarityValue.startsWith(r)) ?? "Normal";
  const rarityIndex = lines.findIndex((line) => line.startsWith("Rarity:"));
  const header = lines.slice(rarityIndex + 1).filter((line) => line !== "--------" && !line.startsWith("Item Level:") && !line.startsWith("Sockets:"));
  const name = header[0] ?? "Unknown item";
  const baseType = header[1] ?? name;
  const itemLevel = Number(value("Item Level:") ?? 0) || 0;
  const implicitIndex = lines.findIndex((line) => /implicit modifier/i.test(line));
  const modLines = lines.filter((line) => /(?:\+\d|\d+%|increased|adds? \d|to maximum|gain \d|regenerate|grants?)/i.test(line) && !/requires|item level|physical damage|critical hit chance|attacks per second|evasion rating|armour:|energy shield/i.test(line));
  const marked = [...raw.matchAll(/\{\s*(Prefix|Suffix) Modifier[^}]*\}\s*([^\r\n]+)/gi)];
  const explicitMods: ItemMod[] = marked.map((match) => ({ text: (match[2] ?? "").trim(), side: (match[1] ?? "Prefix").toLowerCase() as ItemMod["side"], tags: [] }));
  if (explicitMods.length === 0) {
    const uniqueLines = [...new Set(modLines)];
    const implicitCount = implicitIndex >= 0 ? 1 : 0;
    explicitMods.push(...uniqueLines.slice(implicitCount).map((text) => ({ text, side: classifyMod(text), tags: [] })));
  }
  const implicitMods = implicitIndex >= 0 ? [lines[implicitIndex + 1] ?? "Implicit modifier"] : [];
  const prefixCount = explicitMods.filter((mod) => mod.side === "prefix").length;
  const suffixCount = explicitMods.filter((mod) => mod.side === "suffix").length;
  const maxMods = rarity === "Rare" ? 6 : rarity === "Magic" ? 2 : 0;
  const maxPrefix = rarity === "Rare" ? 3 : rarity === "Magic" ? 1 : 0;
  const maxSuffix = rarity === "Rare" ? 3 : rarity === "Magic" ? 1 : 0;
  const sockets = lines.find((line) => line.startsWith("Sockets:"))?.slice(8).trim().split(/\s+/).filter(Boolean) ?? [];
  return {
    itemClass, rarity, name, baseType, itemLevel, implicitMods, explicitMods: explicitMods.slice(0, maxMods || explicitMods.length), sockets,
    corrupted: lines.some((line) => /^corrupted$/i.test(line)), rawText: raw,
    openPrefixes: Math.max(0, maxPrefix - prefixCount), openSuffixes: Math.max(0, maxSuffix - suffixCount),
  };
}
export function cleanOcrItemText(noisyText: string): string {
  return noisyText.replace(/\r/g, "\n").replace(/[|¦]/g, "I").replace(/Item Leve[I1l]\s*:/gi, "Item Level:").replace(/\+\s*l(?=\d)/gi, "+1").replace(/(?<=\d)l(?=\s|%)/gi, "1")
    .replace(/(\d)[oO](?=\d|%|\b)/g, "$10")
    .replace(/(?:Press|Hold|Use)\s+(?:[A-Z]|\w+)\s+to\s+[^\n]+/gi, "")
    .replace(/\b(?:Life|Mana|Shield)\s*[:：]\s*\d+\b/gi, "")
    .replace(/([A-Za-z])\n(?=[a-z])/g, "$1 ")
    .split("\n").map((line) => line.trim()).filter(Boolean).join("\n").replace(/\n{2,}/g, "\n").trim();
}
export function parseOcrItemText(noisyText: string): ParsedItem { return parseClipboardItem(cleanOcrItemText(noisyText)); }
export const sampleItems = [
  { id: "bow", label: "Rare bow · ilvl 82", text: "Item Class: Bows\nRarity: Rare\nHorizon Song\nHighland Bow\n--------\nPhysical Damage: 41-123\nItem Level: 82\n--------\n+2 to Level of all Projectile Skills\nAdds 18 to 32 Physical Damage\n+34% to Fire Resistance\n+28% to Lightning Resistance\n+12% to Attack Speed\n+31% to Critical Damage Bonus\n" },
  { id: "boots", label: "Rare boots · open prefix", text: "Item Class: Boots\nRarity: Rare\nStorm Trail\nWyvernscale Boots\n--------\nItem Level: 76\n--------\n+35 to maximum Life\n+29% to Cold Resistance\n+26% to Fire Resistance\n+18% increased Movement Speed\n" },
  { id: "ring", label: "Rare ring · ilvl 68", text: "Item Class: Rings\nRarity: Rare\nDoom Grip\nAmethyst Ring\n--------\nItem Level: 68\n--------\n+22% to Chaos Resistance\n+41 to maximum Mana\n+24% to Fire Resistance\n" },
  { id: "corrupted", label: "Corrupted rare · full", text: "Item Class: Body Armours\nRarity: Rare\nGale Shell\nExperted Full Plate\n--------\nItem Level: 84\n--------\n+112 to maximum Life\n+34% to Fire Resistance\n+32% to Cold Resistance\n+30% to Lightning Resistance\n+8% increased Armour\n+34 to maximum Life\nCorrupted\n" },
] as const;
export const noisyOcrSamples = [
  "Item Class: Boots\nRarity: Rare\nStorm Track\nWyvernscale Boots\nItem LeveI: 78\n+ l2% increased Movement Speed\n+3O% to Fire Resistance\nLife: 456",
  "Item Class: Rings\nRarity: Rare\nDoom Grlp\nAmethyst Ring\nItem Level: 7O\n+2O% to Chaos Resistance\n+4l to maximum Life\nHold ALT to compare",
] as const;
