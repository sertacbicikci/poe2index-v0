export const SITE = 'https://www.poe2index.com';
export type Quote = { id: string; name: string; iconUrl?: string; averagePerDivine?: number | null; lowPerDivine: number | null; highPerDivine: number | null };
export type Exchange = { league: string; leagues: string[]; snapshotAt: string; divineQuotes: Quote[] };
export type Item = { id: number; name: string; slot?: string; base?: string; type: string; variant?: string; price: number; count: number; icon?: string; series: (number | null)[] };
export type Feed = { league: string; snapshotAt: string; partial?: boolean; items: Item[] };
export type History = {daysAgo:number;value:number;count:number}[];
export type Point = {hour:number;mirror:number|null;exalted:number|null};
export const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
export const fmt = (n: number | null | undefined) => typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('en-US',{maximumSignificantDigits:5}) : '—';
export function rate(q?: Quote) {
  if (!q) return null;
  if (q.id === 'divine') return 1;
  if (positive(q.averagePerDivine)) return q.averagePerDivine;
  return positive(q.lowPerDivine) && positive(q.highPerDivine) ? (q.lowPerDivine+q.highPerDivine)/2 : null;
}
export function convert(amount:number, from?:Quote, to?:Quote) {
  const a=rate(from), b=rate(to);
  return Number.isFinite(amount)&&amount>=0&&a!==null&&b!==null ? amount/a*b : null;
}
export function change(item: Item, days=1) {
  const last=item.series.at(-1), previous=item.series.at(-1-days);
  return typeof last==='number'&&typeof previous==='number'&&Number.isFinite(last)&&Number.isFinite(previous)&&previous>-100 ? (100+last)/(100+previous)*100-100 : null;
}
// Match the website's percentage calculation for the selected snapshot period.
export function trendPercent(values: (number|null)[]) {
  const first=values[0], last=values.at(-1);
  return positive(first)&&positive(last)?(last/first-1)*100:null;
}
export function itemKey(item:Item) {return item.type+':'+item.id;}
export function slug(name:string) {return name.normalize('NFKD').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
export function mirrorProgress(saved:number,price:number|null) {
  return Number.isFinite(saved)&&saved>=0&&positive(price)? {percent:Math.min(100,saved/price*100),remaining:Math.max(0,price-saved)} : null;
}
export async function get<T>(path:string, signal?:AbortSignal):Promise<T>{
  const response=await fetch(SITE+path,{signal,headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('Market data unavailable');
  return await response.json() as T;
}
