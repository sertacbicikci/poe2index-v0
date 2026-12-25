export type ItemRarity = "Normal" | "Magic" | "Rare" | "Unique";
export type ModSide = "prefix" | "suffix";
export interface ItemMod { text: string; side: ModSide; tags: string[]; }
export interface ParsedItem {
  itemClass: string; rarity: ItemRarity; name: string; baseType: string; itemLevel: number;
  implicitMods: string[]; explicitMods: ItemMod[]; sockets: string[]; corrupted: boolean; rawText: string;
  openPrefixes: number; openSuffixes: number;
}
export interface OcrProvider { readImage(file: Blob): Promise<string>; }
export interface StorageAdapter { get<T>(key: string): Promise<T | null>; set<T>(key: string, value: T): Promise<void>; remove(key: string): Promise<void>; }
export interface NotificationAdapter { notify(title: string, body: string): Promise<void>; }
