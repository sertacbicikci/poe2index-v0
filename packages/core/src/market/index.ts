import currencyData from "../data/currency.json";

export interface TrackedOrb { id: string; name: string; metadataId: string; iconUrl?: string; }
export interface CurrencyExchangeMarket {
  league: string;
  market_id: string;
  market_pair: string[];
  volume_traded: Record<string, number>;
  lowest_ratio: Record<string, number>;
  highest_ratio: Record<string, number>;
}
export interface OrbExchangeQuote {
  id: string;
  name: string;
  lowExalted: number | null;
  highExalted: number | null;
  volume: number | null;
  marketId: string | null;
}
export interface DivineExchangeQuote {
  id: string;
  name: string;
  iconUrl: string;
  lowPerDivine: number | null;
  highPerDivine: number | null;
  averagePerDivine?: number | null;
  volume: number | null;
  marketId: string | null;
}
export const trackedOrbs = currencyData as TrackedOrb[];

const currencyNames: Record<string, string> = Object.fromEntries(trackedOrbs.map((orb) => [orb.metadataId, orb.name]));
const currencyNameOverrides: Record<string, string> = {
  CurrencyRemoveMod: "Orb of Annulment",
  CurrencyUpgradeRandomly: "Orb of Chance",
  CurrencyUpgradeToRare: "Orb of Alchemy",
  CurrencyUpgradeToMagic: "Orb of Transmutation",
  CurrencyAddModToMagic: "Orb of Augmentation",
  CurrencyCorrupt: "Vaal Orb",
  CurrencyDuplicate: "Mirror of Kalandra",
  CurrencyModValues: "Divine Orb",
  CurrencyAddModToRare: "Exalted Orb",
  CurrencyUpgradeMagicToRare: "Regal Orb",
  CurrencyRerollRare: "Chaos Orb",
  CurrencyAddGemSocket: "Lesser Jeweller's Orb",
  CurrencyAddSkillGemSocket3: "Lesser Jeweller's Orb",
  CurrencyAddSkillGemSocket4: "Greater Jeweller's Orb",
  CurrencyAddSkillGemSocket5: "Perfect Jeweller's Orb",
  CurrencyAddEquipmentSocket: "Artificer's Orb",
  CurrencyAddEquipmentSocketShard: "Artificer's Shard",
  CurrencyAddModToMagic2: "Greater Orb of Augmentation",
  CurrencyAddModToMagic3: "Perfect Orb of Augmentation",
  CurrencyAddModToRare2: "Greater Exalted Orb",
  CurrencyAddModToRare3: "Perfect Exalted Orb",
  CurrencyUpgradeMagicToRare2: "Greater Regal Orb",
  CurrencyUpgradeMagicToRare3: "Perfect Regal Orb",
  CurrencyRerollRare2: "Greater Chaos Orb",
  CurrencyRerollRare3: "Perfect Chaos Orb",
  CurrencyUpgradeToMagic2: "Greater Orb of Transmutation",
  CurrencyUpgradeToMagic3: "Perfect Orb of Transmutation",
  CurrencyIdentification: "Scroll of Wisdom",
  CurrencyFractureRare: "Fracturing Orb",
  CurrencyRerollRemnant: "Liquid Verisium",
  CurrencyCorruptedEssenceAbyss: "Essence of the Abyss",
  CurrencyBreachShard: "Breach Splinter",
  CurrencyBreachstone: "Breachstone",
  CurrencyVerisiumAlloy1: "Runic Alloy",
  CurrencyVerisiumAlloy2: "Adaptive Alloy",
  CurrencyVerisiumAlloy3: "Protective Alloy",
  CurrencyVerisiumAlloy4: "Expansive Alloy",
  CurrencyVerisiumAlloy5: "Swift Alloy",
  CurrencyVerisiumAlloy6: "Cyclonic Alloy",
  CurrencyVerisiumAlloy7: "Prismatic Alloy",
  CurrencyVerisiumAlloy8: "Mystic Alloy",
  CurrencyVerisiumAlloy9: "Sovereign Alloy",
  CurrencyVerisiumAlloy10: "Celestial Alloy",
  CurrencyVerisiumAlloy11: "Transcendent Alloy",
  CurrencyVerisiumAlloy12: "The Runebinder's Alloy",
  CurrencyVerisiumAlloy13: "The Runefather's Alloy",
  CurrencyVerisiumMetal1: "Verisium",
  CurrencyVerisiumMetal2: "Exceptional Verisium",
  VerisiumMetal1: "Verisium",
  VerisiumMetal2: "Exceptional Verisium",
  CurrencyVerisiumMetalUnique1: "Revered Starlit Ore",
  CurrencyVerisiumMetalUnique2: "Venerable Starlit Ore",
  CurrencyVerisiumMetalUnique3: "Warding Starlit Ore",
  CurrencyVerisiumMetalUnique4: "Veridical Starlit Ore",
  VerisiumMetalUnique1: "Revered Starlit Ore",
  VerisiumMetalUnique2: "Venerable Starlit Ore",
  VerisiumMetalUnique3: "Warding Starlit Ore",
  VerisiumMetalUnique4: "Veridical Starlit Ore",
  VerisiumOreUniqueTheUnleashed: "Revered Starlit Ore",
  VerisiumOreUniqueEyesOfTheRunefather: "Venerable Starlit Ore",
  VerisiumOreUniqueStolvarheim: "Warding Starlit Ore",
  VerisiumOreUniqueSerlesGrit: "Starlit Ore",
  VerisiumOreUniqueEventidePetals: "Veridical Starlit Ore",
  ConquerorsReforgeArmour: "Incurable Hide",
  ConquerorsReforgeWeapon: "Sanguine Iron",
  ConquerorsReforgeJewellery: "Auric Gold",
  ConquerorsReforgeJewel: "Conqueror's Jewel Reforge",
  OmenWhittling: "Omen of Whittling",
  OmenCorruption: "Omen of Corruption",
  OmenGreaterExaltation: "Omen of Greater Exaltation",
  OmenSinistralExaltation: "Omen of Sinistral Exaltation",
  OmenDextralExaltation: "Omen of Dextral Exaltation",
  OmenSinistralAnnulment: "Omen of Sinistral Annulment",
  OmenDextralAnnulment: "Omen of Dextral Annulment",
  OmenAmelioration: "Omen of Amelioration",
  OmenResurgence: "Omen of Resurgence",
  OmenLight: "Omen of Light",
  OmenAbyssalEchoes: "Omen of Abyssal Echoes",
  OmenChaoticMonsters: "Omen of Chaotic Monsters",
  OmenHomogenisingExaltation: "Omen of Homogenising Exaltation",
  OmenInfinite: "Omen of the Infinite",
  OmenSinistralErasure: "Omen of Sinistral Erasure",
  OmenDextralErasure: "Omen of Dextral Erasure",
  OmenHunt: "Omen of the Hunt",
  OmenSellVendorRandomise: "Omen · Randomise a Vendor's Offerings",
  OmenGambleNoGoldCost: "Omen · Gamble Without Gold Cost",
  OmenTormentedMonsterReleased: "Omen · Release a Tormented Monster",
  OmenStrongboxOpenableAgain: "Omen · Open a Strongbox Again",
};

const currencyArtOverrides: Record<string, string> = {
  CurrencyRemoveMod: "Currency/AnnullOrb",
  CurrencyUpgradeRandomly: "Currency/CurrencyUpgradeToUnique",
  CurrencyCorrupt: "Currency/CurrencyVaal",
  CurrencyAddSkillGemSocket: "Currency/CurrencyRerollSocketNumbers01",
  CurrencyAddSkillGemSocket3: "Currency/CurrencyRerollSocketNumbers01",
  CurrencyAddSkillGemSocket4: "Currency/CurrencyRerollSocketNumbers02",
  CurrencyAddSkillGemSocket5: "Currency/CurrencyRerollSocketNumbers03",
  CurrencyAddModToRare2: "Currency/CurrencyAddModToRare",
  CurrencyAddModToRare3: "Currency/CurrencyAddModToRare",
  CurrencyAddModToMagic2: "Currency/CurrencyAddModToMagic",
  CurrencyAddModToMagic3: "Currency/CurrencyAddModToMagic",
  CurrencyUpgradeMagicToRare2: "Currency/CurrencyUpgradeMagicToRare",
  CurrencyUpgradeMagicToRare3: "Currency/CurrencyUpgradeMagicToRare",
  CurrencyRerollRare2: "Currency/CurrencyRerollRare",
  CurrencyRerollRare3: "Currency/CurrencyRerollRare",
  CurrencyUpgradeToMagic2: "Currency/CurrencyUpgradeToMagic",
  CurrencyUpgradeToMagic3: "Currency/CurrencyUpgradeToMagic",
  CurrencyFractureRare: "Currency/CurrencyFracturing",
  CurrencyBreachShard: "Currency/Breach/BreachstoneSplinter",
  CurrencyAfflictionShard: "Maps/DeliriumSplinter",
  CurrencyAddEquipmentSocket: "Currency/CurrencyAddEquipmentSocket",
  CurrencyRerollRemnant: "Currency/Expedition2/LiquidMetalVerisium",
  CurrencyVerisiumMetal1: "Currency/Expedition2/RefinedVerisium",
  CurrencyVerisiumMetal2: "Currency/Expedition2/PerfectVerisium",
  CurrencyVerisiumAlloy1: "Currency/Expedition2/ScrapVerisium",
  CurrencyVerisiumAlloy2: "Currency/Expedition2/ChippedVerisium",
  CurrencyVerisiumAlloy3: "Currency/Expedition2/ImpureVerisium",
  CurrencyVerisiumAlloy4: "Currency/Expedition2/StandardVerisium",
  CurrencyVerisiumAlloy9: "Currency/Expedition2/Alloy1",
  CurrencyJewelleryQualityAttack: "Currency/Breach/BreachCatalystAttack",
  CurrencyJewelleryQualityAttribute: "Currency/Breach/BreachCatalystAttribute",
  CurrencyJewelleryQualityCaster: "Currency/Breach/BreachCatalystCaster",
  CurrencyJewelleryQualityCold: "Currency/Breach/BreachCatalystCold",
  CurrencyJewelleryQualityDefences: "Currency/Breach/BreachCatalystDefences",
  CurrencyJewelleryQualityFire: "Currency/Breach/BreachCatalystFire",
  CurrencyJewelleryQualityLife: "Currency/Breach/BreachCatalystLife",
  CurrencyJewelleryQualityLightning: "Currency/Breach/BreachCatalystLightning",
  CurrencyJewelleryQualityMana: "Currency/Breach/BreachCatalystMana",
  CurrencyJewelleryQualityPhysical: "Currency/Breach/BreachCatalystPhysical",
  CurrencyJewelleryQualitySpeed: "Currency/Breach/BreachCatalystSpeed",
  CurrencyMagicQuality: "Currency/CurrencyWeaponMagicQuality",
  OmenOnChaosLowestLevelMod: "Currency/Omens/VoodooOmens1Dark",
  OmenOnExaltAddTwoMods: "Currency/Omens/VoodooOmens1Yellow",
  VerisiumMetal1: "Currency/Expedition2/RefinedVerisium",
  VerisiumMetal2: "Currency/Expedition2/PerfectVerisium",
  VerisiumAlloy1: "Currency/Expedition2/ScrapVerisium",
  VerisiumAlloy2: "Currency/Expedition2/ChippedVerisium",
  VerisiumAlloy3: "Currency/Expedition2/ImpureVerisium",
  VerisiumAlloy4: "Currency/Expedition2/StandardVerisium",
  VerisiumAlloy9: "Currency/Expedition2/Alloy1",
};

function tieredName(leaf: string, base: string): string | undefined {
  const tail = leaf.slice(base.length);
  if (!tail) return undefined;
  const tier = Number(tail);
  if (!Number.isInteger(tier) || tier < 2 || tier > 3) return undefined;
  const level = tier === 2 ? "Greater" : "Perfect";
  if (base === "CurrencyAddModToRare") return `${level} Exalted Orb`;
  if (base === "CurrencyRerollRare") return `${level} Chaos Orb`;
  if (base === "CurrencyUpgradeMagicToRare") return `${level} Regal Orb`;
  if (base === "CurrencyAddModToMagic") return `${level} Orb of Augmentation`;
  if (base === "CurrencyUpgradeToMagic") return `${level} Orb of Transmutation`;
  if (base === "CurrencyAddSkillGemSocket") return `${level} Jeweller's Orb`;
  return undefined;
}

function generatedCurrencyName(leaf: string): string {
  const tiered = ["CurrencyAddModToRare", "CurrencyRerollRare", "CurrencyUpgradeMagicToRare", "CurrencyAddModToMagic", "CurrencyUpgradeToMagic", "CurrencyAddSkillGemSocket"]
    .map((base) => tieredName(leaf, base)).find(Boolean);
  if (tiered) return tiered;

  const essence = leaf.match(/^(Currency)?(Lesser|Greater|Perfect|Corrupted)?Essence([A-Z].*)$/);
  if (essence) {
    const [, , rank, kind] = essence;
    const prefix = rank ? `${rank} ` : "";
    const properKind = kind === "Abyss" ? "the Abyss" : (kind ?? "").replace(/([a-z])([A-Z])/g, "$1 $2");
    return `${prefix}Essence of ${properKind}`;
  }
  const omen = leaf.match(/^OmenOn(.+)$/);
  if (omen) {
    const effect = omen[1]!.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2").replace(/Guarentee/g, "Guarantee").replace(/Exp/g, "XP").replace(/Mod/g, "Modifier");
    return `Omen · ${effect}`;
  }
  const reforge = leaf.match(/^ConquerorsReforge(.+)$/);
  if (reforge) {
    const detail = reforge[1]!.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
    return `Conqueror's ${detail} Reforge`;
  }
  const quality = leaf.match(/^(Jewellery|Jewel)Quality(.+)$/);
  if (quality) return `${quality[1]} Quality · ${quality[2]!.replace(/([a-z])([A-Z])/g, "$1 $2")}`;
  const distilled = leaf.match(/^(Endgame)?DistilledEmotion(?:TimeLost)?(\d+)$/);
  if (distilled) return `${distilled[1] ? "Endgame " : ""}Distilled Emotion · Tier ${distilled[2]}`;
  const kalguuranGem = leaf.match(/^(?:Currency)?SetKalguuranSkillGemLevel(\d+)$/);
  if (kalguuranGem) return `Kalguuran Skill Gem · Level ${kalguuranGem[1]}`;

  return leaf.replace(/^Currency/, "").replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2").replace(/([A-Za-z])(\d)/g, "$1 $2").replace(/Shard$/, " Shard").trim() || "Currency";
}

function itemName(metadataId: string): string {
  const leaf = metadataId.split("/").at(-1) ?? metadataId;
  return currencyNameOverrides[leaf] ?? currencyNames[metadataId] ?? generatedCurrencyName(leaf);
}

function currencyId(metadataId: string): string {
  const leaf = metadataId.split("/").at(-1) ?? metadataId;
  return leaf.replace(/^Currency/, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/([a-z\d])([A-Z])/g, "$1-$2").toLowerCase().replace(/^-|-$/g, "") || "currency";
}

export function currencyIcon(metadataId: string): string {
  const relativePath = metadataId.replace(/^Metadata\/Items\//, "");
  const leaf = metadataId.split("/").at(-1) ?? metadataId;
  const iconPath = currencyArtOverrides[leaf] ?? (leaf.startsWith("Omen") ? `Currency/Omens/${leaf}` : relativePath);
  return `https://web.poecdn.com/image/Art/2DItems/${iconPath}.png?scale=1&scaleIndex=0&w=1&h=1`;
}

function currenciesForLeague(markets: CurrencyExchangeMarket[], league: string): TrackedOrb[] {
  const ids = new Set(markets.filter((market) => market.league === league).flatMap((market) => market.market_pair).filter((metadataId) => metadataId.includes("/Currency/")));
  const byMetadata = new Map(trackedOrbs.map((orb) => [orb.metadataId, orb]));
  for (const metadataId of ids) {
    if (!byMetadata.has(metadataId)) byMetadata.set(metadataId, { id: currencyId(metadataId), name: itemName(metadataId), metadataId });
  }
  return [...byMetadata.values()].filter((orb) => ids.has(orb.metadataId)).map((orb) => ({ ...orb, iconUrl: currencyIcon(orb.metadataId) }));
}

export function getCurrencyExchangeLeagues(markets: CurrencyExchangeMarket[]): string[] {
  return [...new Set(markets.map((market) => market.league).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

export function getOfficialOrbQuotes(markets: CurrencyExchangeMarket[], league: string): OrbExchangeQuote[] {
  const exalted = trackedOrbs.find((orb) => orb.id === "exalted");
  if (!exalted) return [];
  return trackedOrbs.map((orb) => {
    if (orb.id === "exalted") return { id: orb.id, name: orb.name, lowExalted: 1, highExalted: 1, volume: null, marketId: null };
    const market = markets
      .filter((candidate) => candidate.league === league && candidate.market_pair.includes(orb.metadataId) && candidate.market_pair.includes(exalted.metadataId))
      .sort((a, b) => (b.volume_traded[orb.metadataId] ?? 0) - (a.volume_traded[orb.metadataId] ?? 0))[0];
    if (!market) return { id: orb.id, name: orb.name, lowExalted: null, highExalted: null, volume: null, marketId: null };
    const ratios = [market.lowest_ratio, market.highest_ratio]
      .map((ratio) => {
        const exaltedAmount = ratio[exalted.metadataId];
        const orbAmount = ratio[orb.metadataId];
        return exaltedAmount !== undefined && orbAmount ? exaltedAmount / orbAmount : Number.NaN;
      })
      .filter((value) => Number.isFinite(value) && value > 0);
    if (!ratios.length) return { id: orb.id, name: orb.name, lowExalted: null, highExalted: null, volume: market.volume_traded[orb.metadataId] ?? null, marketId: market.market_id };
    return {
      id: orb.id,
      name: orb.name,
      lowExalted: Math.min(...ratios),
      highExalted: Math.max(...ratios),
      volume: market.volume_traded[orb.metadataId] ?? null,
      marketId: market.market_id,
    };
  });
}

export function getOfficialDivineQuotes(markets: CurrencyExchangeMarket[], league: string): DivineExchangeQuote[] {
  const exchangeCurrencies = currenciesForLeague(markets, league);
  const divine = exchangeCurrencies.find((orb) => orb.id === "divine" || orb.metadataId === "Metadata/Items/Currency/CurrencyModValues");
  if (!divine) return [];
  return exchangeCurrencies.map((orb) => {
    if (orb.metadataId === divine.metadataId) return { id: orb.id, name: orb.name, iconUrl: orb.iconUrl!, lowPerDivine: 1, highPerDivine: 1, volume: null, marketId: null };
    const market = markets
      .filter((candidate) => candidate.league === league && candidate.market_pair.includes(orb.metadataId) && candidate.market_pair.includes(divine.metadataId))
      .sort((a, b) => (b.volume_traded[orb.metadataId] ?? 0) - (a.volume_traded[orb.metadataId] ?? 0))[0];
    if (!market) return { id: orb.id, name: orb.name, iconUrl: orb.iconUrl!, lowPerDivine: null, highPerDivine: null, volume: null, marketId: null };
    const ratios = [market.lowest_ratio, market.highest_ratio]
      .map((ratio) => {
        const targetAmount = ratio[orb.metadataId];
        const divineAmount = ratio[divine.metadataId];
        return targetAmount !== undefined && divineAmount ? targetAmount / divineAmount : Number.NaN;
      })
      .filter((value) => Number.isFinite(value) && value > 0);
    if (!ratios.length) return { id: orb.id, name: orb.name, iconUrl: orb.iconUrl!, lowPerDivine: null, highPerDivine: null, volume: market.volume_traded[orb.metadataId] ?? null, marketId: market.market_id };
    const lowPerDivine = Math.min(...ratios);
    const highPerDivine = Math.max(...ratios);
    // Both volumes cover the same pair and hour. Weight each trade by Divines exchanged.
    const average = (market.volume_traded[orb.metadataId] ?? 0) / (market.volume_traded[divine.metadataId] ?? 0);
    return {
      id: orb.id,
      name: orb.name,
      iconUrl: orb.iconUrl!,
      lowPerDivine,
      highPerDivine,
      averagePerDivine: average >= lowPerDivine && average <= highPerDivine ? average : null,
      volume: market.volume_traded[orb.metadataId] ?? null,
      marketId: market.market_id,
    };
  });
}

export type AlertCondition = "DROPS_BELOW" | "RISES_ABOVE";
export interface PriceTick { itemId: string; name: string; price: number; change24h: number; history: number[]; timestamp: number; }
export interface PriceAlert { id: string; itemId: string; name: string; condition: AlertCondition; targetPrice: number; cooldownMinutes: number; active: boolean; lastTriggeredAt?: number; }
export interface AlertTrigger { alertId: string; itemId: string; name: string; price: number; timestamp: number; condition: AlertCondition; }
export function evaluateAlerts(ticks: PriceTick[], alerts: PriceAlert[], tier: "free" | "pro", now = Date.now()): { alerts: PriceAlert[]; triggers: AlertTrigger[]; blockedByLimit: number } {
  const activeAllowed = tier === "free" ? alerts.filter((alert) => alert.active).slice(0, 3) : alerts.filter((alert) => alert.active);
  const allowedIds = new Set(activeAllowed.map((alert) => alert.id));
  let blockedByLimit = 0;
  const triggers: AlertTrigger[] = [];
  const nextAlerts = alerts.map((alert) => {
    if (!alert.active) return alert;
    if (!allowedIds.has(alert.id)) { blockedByLimit++; return alert; }
    const tick = ticks.find((candidate) => candidate.itemId === alert.itemId);
    if (!tick) return alert;
    const crossed = alert.condition === "DROPS_BELOW" ? tick.price <= alert.targetPrice : tick.price >= alert.targetPrice;
    const cooling = alert.lastTriggeredAt !== undefined && now - alert.lastTriggeredAt < alert.cooldownMinutes * 60_000;
    if (crossed && !cooling) {
      triggers.push({ alertId: alert.id, itemId: alert.itemId, name: alert.name, price: tick.price, timestamp: now, condition: alert.condition });
      return { ...alert, lastTriggeredAt: now };
    }
    return alert;
  });
  return { alerts: nextAlerts, triggers, blockedByLimit };
}
