import { getOfficialDivineQuotes } from "@poe2/core";
import type { CurrencyExchangeMarket } from "@poe2/core";

export async function GET(request: Request) {
 const league = new URL(request.url).searchParams.get("league")?.trim();
 if (!league || league.length > 100) return Response.json({error:"League required"},{status:400});
 const latest = Math.floor(Date.now()/3600000)*3600-3600;
 const period = new URL(request.url).searchParams.get("period");
 const count = period==="7D"?7:period==="3D"?3:24;
 const step = period==="7D"||period==="3D"?86400:3600;
 const hours = Array.from({length:count+1},(_,i)=>latest-(count-i)*step);
 const points: {hour:number;mirror:number|null;exalted:number|null}[] = [];
 for(let i=0;i<hours.length;i+=4){
  const batch=await Promise.all(hours.slice(i,i+4).map(async hour=>{
   try {
    const response=await fetch("https://web.poecdn.com/api/currency-exchange/poe2/"+hour,{next:{revalidate:hour===latest?300:86400},signal:AbortSignal.timeout(5000)});
    if(!response.ok) throw Error();
    const data=await response.json() as {markets?:CurrencyExchangeMarket[]};
    const quotes=getOfficialDivineQuotes(data.markets??[],league);
    const rate=(id:string)=>{const q=quotes.find(x=>x.id===id);const v=q?.averagePerDivine;return typeof v==="number"&&Number.isFinite(v)&&v>0?v:null;};
    const mirror=rate("mirror");
    return {hour,mirror:mirror===null?null:1/mirror,exalted:rate("exalted")};
   } catch {return {hour,mirror:null,exalted:null};}
  }));
  points.push(...batch);
 }
 return Response.json({league,points},{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=600"}});
}
