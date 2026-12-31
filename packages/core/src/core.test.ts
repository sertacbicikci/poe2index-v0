import { describe, expect, it } from "vitest";
import { builds, characterPresets, diagnoseCharacter, evaluateAlerts, evaluateCraft, getOfficialOrbQuotes, noisyOcrSamples, parseCharacterText, parseClipboardItem, parseOcrItemText, sampleItems, trackedOrbs } from "./index";
import type { PriceAlert, PriceTick } from "./market";

describe("clipboard parser and OCR cleaner", () => {
  it("parses full rare and corrupted items with no open affix slots", () => {
    const full = parseClipboardItem(sampleItems[3].text);
    expect(full.itemLevel).toBe(84);
    expect(full.corrupted).toBe(true);
    expect(full.explicitMods).toHaveLength(6);
    expect(full.openPrefixes + full.openSuffixes).toBe(0);
  });
  it("detects open slots and item level on a low level item", () => {
    const item = parseClipboardItem(sampleItems[2].text);
    expect(item.itemLevel).toBe(68);
    expect(item.openPrefixes + item.openSuffixes).toBeGreaterThan(0);
  });
  it("cleans OCR number substitutions and removes HUD noise", () => {
    const item = parseOcrItemText(noisyOcrSamples[0]);
    expect(item.rawText).toContain("+12% increased Movement Speed");
    expect(item.rawText).toContain("+30% to Fire Resistance");
    expect(item.rawText).not.toContain("Life: 456");
    expect(item.itemLevel).toBe(78);
  });
  it("handles malformed and empty paste gracefully", () => {
    expect(parseClipboardItem("").itemClass).toBe("Unknown");
  });
  it("reads numeric values from a simplified PoB XML snippet", () => {
    const character = parseCharacterText('<Build level="82" life="2800" es="150" armour="3000" evasion="1200" fireRes="71" coldRes="75" lightningRes="68" chaosRes="-10" dps="65000"/>');
    expect(character.level).toBe(82);
    expect(character.life).toBe(2800);
    expect(character.chaosRes).toBe(-10);
  });
});

describe("craft decision engine", () => {
  it("blocks tiers above the item's level and slots that are full", () => {
    const boots = parseClipboardItem(sampleItems[1].text);
    const result = evaluateCraft(boots);
    expect(result.eligible.every((mod) => boots.itemLevel >= mod.minItemLevel)).toBe(true);
    const lowLevel = evaluateCraft({ ...boots, itemLevel: 64 });
    expect(lowLevel.eligible.some((mod) => mod.id === "boots-life" || mod.id === "boots-move")).toBe(false);
    const full = evaluateCraft(parseClipboardItem(sampleItems[3].text));
    expect(full.eligible).toHaveLength(0);
    expect(full.verdict).toBe("STOP");
  });
  it("returns weighted hit probability and a bounded recommendation", () => {
    const result = evaluateCraft(parseClipboardItem(sampleItems[1].text));
    expect(result.hitProbability).toBeGreaterThan(0);
    expect(result.hitProbability).toBeLessThanOrEqual(100);
    const hitWeight = result.desirable.reduce((sum, mod) => sum + mod.weight, 0);
    const allWeight = result.eligible.reduce((sum, mod) => sum + mod.weight, 0);
    expect(result.hitProbability).toBe(Math.round(hitWeight / allWeight * 1000) / 10);
    expect(["CRAFT_IT", "GAMBLE_ONLY", "STOP"]).toContain(result.verdict);
    expect(result.desirable.length).toBeLessThanOrEqual(5);
  });
});

describe("build plans and orb economy", () => {
  it("keeps build gear free of item prices and reads official currency exchange ratios", () => {
    expect(builds).toHaveLength(13);
    expect(new Set(builds.map((build) => build.id)).size).toBe(builds.length);
    expect(builds.flatMap((build) => [...build.coreRequiredItems, ...build.optionalUpgrades]).every((item) => !("baselineDivines" in item))).toBe(true);
    expect(trackedOrbs).toHaveLength(69);
    const chaos = trackedOrbs.find((orb) => orb.id === "chaos")!;
    const exalted = trackedOrbs.find((orb) => orb.id === "exalted")!;
    const quotes = getOfficialOrbQuotes([{
      league: "Mirage",
      market_id: `${chaos.metadataId}|${exalted.metadataId}`,
      market_pair: [chaos.metadataId, exalted.metadataId],
      volume_traded: { [chaos.metadataId]: 1200, [exalted.metadataId]: 12 },
      lowest_ratio: { [chaos.metadataId]: 100, [exalted.metadataId]: 1 },
      highest_ratio: { [chaos.metadataId]: 120, [exalted.metadataId]: 1 },
    }], "Mirage");
    const chaosQuote = quotes.find((quote) => quote.id === "chaos");
    expect(chaosQuote?.lowExalted).toBeCloseTo(1 / 120);
    expect(chaosQuote?.highExalted).toBeCloseTo(1 / 100);
    expect(chaosQuote?.volume).toBe(1200);
    expect(quotes.find((quote) => quote.id === "divine")?.lowExalted).toBeNull();
  });
});

describe("character diagnostics", () => {
  it("ranks critical issues first, limits top fixes, and finds weakest slot", () => {
    const report = diagnoseCharacter(characterPresets[0]!.data);
    expect(report.topFixes).toHaveLength(3);
    expect(report.topFixes[0]?.severity).toBe("CRITICAL");
    expect(report.weakestSlot?.slot).toBe("Rings");
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(100);
  });
});

describe("market alert engine", () => {
  const makeAlert = (id: string, itemId = "divine"): PriceAlert => ({ id, itemId, name: "Divine Orb", condition: "DROPS_BELOW", targetPrice: 5, cooldownMinutes: 30, active: true });
  it("triggers on threshold crossing and observes cooldown", () => {
    const tick: PriceTick = { itemId: "divine", name: "Divine Orb", price: 4.9, change24h: 0, history: [], timestamp: 1000 };
    const first = evaluateAlerts([tick], [makeAlert("a")], "pro", 1000);
    expect(first.triggers[0]?.price).toBe(4.9);
    const cooled = evaluateAlerts([tick], first.alerts, "pro", 2000);
    expect(cooled.triggers).toHaveLength(0);
  });
  it("limits free users to three active alerts", () => {
    const alerts = [makeAlert("1"), makeAlert("2"), makeAlert("3"), makeAlert("4")];
    expect(evaluateAlerts([], alerts, "free").blockedByLimit).toBe(1);
  });
});
