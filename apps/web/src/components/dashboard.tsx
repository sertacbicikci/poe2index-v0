"use client";
import {useSpikes} from "./spikes";
import Link from "next/link";
import {useEffect,useState} from "react";
import {Activity,ArrowRight,ArrowRightLeft,Flame,Gem,RefreshCw,Search,Coins} from "lucide-react";
import {Card,ChangeBadge,SegmentedControl} from "./reference";
import {usePrices,series,related,Plot,ItemIcon,div,fmt,type Item} from "./prices";
import {trackedOrbs,currencyIcon} from "@poe2/core";

const filters=["All","Top Gainers","Top Losers","Trending Items","Unusual Activity","Market Crash","Undervalued Items"];
const notes=["Ranked by absolute daily price movement.","Largest daily increases.","Largest daily decreases.","Rising prices over two days. A demand signal, not confirmed sales.","Daily move over 10% and twice the previous average absolute move.","Daily declines of at least 20%.","Discount to the preceding six-day mean. No guarantee of a rebound."];
const pct=(a:number,b:number)=>b>0?(a/b-1)*100:NaN;
const avg=(arr:number[])=>arr.reduce((a,b)=>a+b,0)/arr.length;
function stats(item:Item){
 const s=series(item),day=pct(item.price,s.at(-2)!),past=s.slice(0,-1).filter(Number.isFinite);
 return {item,s,day,discount:pct(item.price,avg(past)),prior:pct(s.at(-2)!,s.at(-3)!),noise:avg(past.slice(1).map((v,i)=>Math.abs(pct(v,past[i]!))))};
}
function Badge({n}:{n:number}){return Number.isFinite(n)?<ChangeBadge change={n} locale="en-US"/>:<span>—</span>}
export function UniqueTable({initial="",mode="catalog"}:{initial?:string;mode?:string}){
 const {feed,open,error,refresh}=usePrices(),[q,set]=useState(initial),[tab,change]=useState("All"),[limit,more]=useState(25),[category,setCategory]=useState("All"),[period,setPeriod]=useState("24H");
 const catalog=mode==="catalog",compact=mode==="small",idx=filters.indexOf(tab);
 const spikes=useSpikes(catalog?"":feed?.league??"");
 if(!feed)return <p>{error?<button onClick={refresh}>Prices unavailable · Retry</button>:"Loading prices…"}</p>;
 const matching=feed.items.filter(i=>[i.name,i.variant,i.slot,i.base].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
 const categories=Array.from(new Set(feed.items.map(i=>i.type))).sort();
 const pool=catalog?matching:Array.from(new Map(matching.filter(i=>!i.variant&&i.count>=5&&(category==="All"||i.type===category)).reverse().map(i=>[i.name,i])).values()).sort((a,b)=>b.count-a.count);
 const selectedPeriod=idx>=3?"24H":period;
 const rows=pool.map(item=>{const r=stats(item);return !catalog&&selectedPeriod!=="24H"?{...r,day:pct(item.price,r.s.at(-(selectedPeriod==="3D"?4:8))!)}:r}).filter(r=>catalog||Number.isFinite(r.day)&&[true,r.day>0,r.day<0,r.day>0&&r.prior>0,Math.abs(r.day)>=10&&Math.abs(r.day)>2*r.noise,r.day<=-20,r.discount<0][idx]);
 if(!catalog)rows.sort((a,b)=>idx===6?a.discount-b.discount:idx===2||idx===5?a.day-b.day:idx===0||idx===4?Math.abs(b.day)-Math.abs(a.day):b.day-a.day);
 const select=(v:string)=>{change(v);more(25)};
 return <Card className="marketlist" title={catalog?"Unique prices":compact?"Market Movers":"Unique price movements"} icon={<Flame/>} actions={catalog?
 <label className="search-field"><Search size={16}/><input aria-label="Find a Unique" value={q} placeholder="Name, slot or base…" onChange={e=>{set(e.target.value);more(25)}}/></label>:
 compact?<SegmentedControl label="Direction" value={tab} options={filters.slice(0,3).map(value=>({value,label:value.replace("Top ","")}))} onChange={select}/>:undefined}>
 {!catalog&&!compact&&<div className="categories">{filters.map(f=><button key={f} aria-pressed={tab===f} onClick={()=>select(f)}>{f}</button>)}</div>}
 {!catalog&&!compact&&<div className="row" style={{flexWrap:"wrap",gap:12}}><label>Category <select value={category} onChange={e=>{setCategory(e.target.value);more(25)}}><option>All</option>{categories.map(c=><option key={c} value={c}>{c.replace("Unique","Unique ")}</option>)}</select></label><label>Period <select value={selectedPeriod} disabled={idx>=3} onChange={e=>{setPeriod(e.target.value);more(25)}}>{["24H","3D","7D"].map(p=><option key={p}>{p}</option>)}</select></label><label className="search-field"><Search size={16}/><input aria-label="Find mover" value={q} placeholder="Find item…" onChange={e=>{set(e.target.value);more(25)}}/></label></div>}
 <p className="note">{catalog?matching.length+" items · Select an item for 14-day history.":pool.length+" Uniques with at least 5 listings · "+rows.length+" matches · "+(selectedPeriod==="24H"?notes[idx]:"Ranked by "+selectedPeriod+" price movement.")}</p>
 <div className={catalog?"":"spikeRow"}><div className="ticker labels"><span>Item</span><span>Slot</span><span>Price</span><span>{idx===6?"vs avg":catalog?"Daily":selectedPeriod}</span><span>Trend (7D)</span></div>{!catalog&&<span className="spikeLabel">Notes</span>}</div>
 {rows.slice(0,compact?6:limit).map(({item,s,day,discount})=>{
 const guides=related(item);
 return <div key={item.type+item.id} className={catalog?"":"spikeRow"}><button className="ticker" onClick={()=>open(item)}>
 <span className="itemtitle"><ItemIcon item={item}/><span>{item.name}<small>{item.variant||item.base}{guides.length?" · "+guides.length+" build"+(guides.length>1?"s":""):""}</small></span></span>
 <span>{item.slot}</span><b>{div(item.price)}</b><Badge n={idx===6?discount:day}/><span style={{color:day>=0?"var(--up)":"var(--down)"}}><Plot values={s} mini/></span>
 </button>{!catalog&&spikes.button(item)}</div>})}
 {spikes.panel}
 {!rows.length&&<p className="note">No matching items.</p>}
 {compact?<Link className="more" href="/movers">View all movers <ArrowRight size={14}/></Link>:limit<rows.length&&<button className="more" onClick={()=>more(limit+25)}>Show more</button>}
 </Card>
}

function Rates(){
 const {feed}=usePrices(),[days,set]=useState("7D");
 type History={league:string;points:{hour:number;mirror:number|null;exalted:number|null}[];partial?:boolean;checkedAt?:string};
 const [history,setHistory]=useState<Record<string,History>>({}),[errors,setErrors]=useState<Record<string,boolean>>({}),[retry,reload]=useState(0);
 const league=feed?.league;
 useEffect(()=>{
 if(!league)return;
 const key=league+":"+days;
 let disposed=false;
 let pending:AbortController|undefined;
 const load=async()=>{
 if(disposed||pending)return;
 const ctrl=new AbortController();
 pending=ctrl;
 const timeout=window.setTimeout(()=>ctrl.abort(),12000);
 try{
 const r=await fetch("/api/economy/hourly?league="+encodeURIComponent(league)+"&period="+days,{signal:ctrl.signal});
 if(!r.ok)throw Error();
 const data=await r.json() as History;
 if(data.league!==league||!data.points?.some(p=>Number.isFinite(p.mirror)||Number.isFinite(p.exalted)))throw Error();
 if(!disposed){setHistory(prev=>({...prev,[key]:{...data,checkedAt:data.checkedAt??new Date().toISOString()}}));setErrors(prev=>({...prev,[key]:false}));}
 }catch{if(!disposed)setErrors(prev=>({...prev,[key]:true}));}
 finally{window.clearTimeout(timeout);pending=undefined;}
 };
 void load();
 const timer=window.setInterval(load,300000);
 return()=>{disposed=true;pending?.abort();window.clearInterval(timer);};
 },[league,days,retry]);
 const key=league+":"+days;
 const snapshot=history[key],points=snapshot?.points;
 const hourError=errors[key]??false;
 const prices=["mirror","exalted"].map(key=>(points??[]).map(p=>(key==="mirror"?p.mirror:p.exalted)??NaN));
 // Use the first available real snapshot as the baseline when the earliest one is missing.
 const normalized=prices.map(arr=>{const baseline=arr.find(Number.isFinite)??NaN;return arr.map(n=>pct(n,baseline));});
 const chartReady=normalized.some(arr=>arr.some(Number.isFinite));
 const checkTime=snapshot?.checkedAt?new Date(snapshot.checkedAt).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"UTC"}):"";
 return <Card title="Currency trends" icon={<Activity/>} actions={<SegmentedControl label="Period" value={days} onChange={set} options={["24H","3D","7D"].map(value=>({value,label:value}))}/>}>
 <div className="pair">{prices.map((s,i)=><div key={i}><small><i/>{i?"Exalted per Divine":"Divines per Mirror"}</small><strong>{fmt(s.at(-1)!)}</strong> <Badge n={normalized[i]!.at(-1)!}/></div>)}</div>
 <div className="history-chart">
 {chartReady&&points?<Plot values={normalized[0]!} second={normalized[1]!} unit="%" labels={points.map(p=>days==="24H"?new Date(p.hour*1000).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"UTC"})+" UTC":new Date(p.hour*1000).toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"}))}/>:<div className="plot history-placeholder" role="status"><p className="note">{hourError?"Hourly history unavailable.":points?"No market quotes available.":"Loading hourly GGG history…"}</p></div>}
 </div>
 <p className="note history-note">{points?`GGG hourly trades · ${points.filter(p=>p.mirror!==null||p.exalted!==null).length}/${points.length} snapshots · Missing snapshots are not estimated.${snapshot?.partial?" Partial history; change is relative to the first available quote.":""}${checkTime?" Checked "+checkTime+" UTC.":""}`:"GGG hourly trades · Missing snapshots are not estimated."} {hourError&&points&&"Refresh failed; showing last checked history. "}{(hourError||snapshot?.partial)&&<button type="button" className="gold" onClick={()=>reload(n=>n+1)}>Retry</button>}</p>
 <Link className="more" href="/market">Currency exchange <ArrowRight size={14}/></Link>
 </Card>
}

function QuickExchange(){
 const {feed,error,busy}=usePrices();
 const [from,setFrom]=useState("divine"),[to,setTo]=useState("exalted"),[amount,setAmount]=useState("1");
 const choices=trackedOrbs.filter(o=>o.id==="divine"||feed?.currencies.some(c=>c.id===o.id&&Number.isFinite(c.price)&&c.price>0));
 const price=(id:string)=>id==="divine"?1:feed?.currencies.find(c=>c.id===id)?.price??NaN;
 const a=price(from),b=price(to),n=Number(amount);
 const valid=amount.trim()!==""&&Number.isFinite(n)&&n>=0&&Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>0;
 const field=(id:string,change:(v:string)=>void,label:string)=>{
 const orb=trackedOrbs.find(o=>o.id===id);
 return <label className="variable-currency">{orb&&<img width={28} height={28} src={currencyIcon(orb.metadataId)} alt=""/>}<select aria-label={label} value={id} onChange={e=>change(e.target.value)}>{!choices.some(o=>o.id===id)&&<option value={id}>{orb?.name??id} (unavailable)</option>}{choices.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>;
 };
 return <Card title="Quick Exchange" icon={<ArrowRightLeft/>}>
 <div className="swap-fields">
 <div><span style={{fontSize:12,fontWeight:600}}>You pay</span><div className="swap-input"><input aria-label="Amount to convert" type="number" min="0" step="any" value={amount} onChange={e=>setAmount(e.target.value)}/>{field(from,setFrom,"From currency")}</div></div>
 <button type="button" className="swap-button" aria-label="Swap currencies" onClick={()=>{setFrom(to);setTo(from)}}><ArrowRightLeft size={19}/></button>
 <div><span style={{fontSize:12,fontWeight:600}}>You receive (est.)</span><div className="swap-input"><output aria-live="polite">{valid?"≈ "+fmt(n*a/b):"—"}</output>{field(to,setTo,"To currency")}</div></div>
 </div>
 <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,marginTop:16,marginBottom:12}}><small style={{marginRight:4}}>Quick select:</small>{["divine","exalted","chaos","mirror"].filter(id=>choices.some(o=>o.id===id)).map(id=><button type="button" style={{fontSize:12,padding:"6px 10px",borderRadius:8,border:"1px solid "+(to===id?"#b99555":"#303138"),background:to===id?"#30291e":"transparent",color:to===id?"#eac07a":"inherit"}} key={id} aria-pressed={to===id} onClick={()=>setTo(id)}>{trackedOrbs.find(o=>o.id===id)?.name}</button>)}</div>
 <div style={{display:"flex",flexWrap:"wrap",justifyContent:"space-between",alignItems:"center",gap:8,marginTop:12}}>
 <small style={{color:"var(--gold, #eac07a)"}}>{valid?"1 "+(trackedOrbs.find(o=>o.id===from)?.name??from)+" ≈ "+fmt(a/b)+" "+(trackedOrbs.find(o=>o.id===to)?.name??to):"Rate or amount unavailable"}</small>
 <small title="Estimated market prices; actual trade rates may differ.">{error?"Stale rates":busy?"Updating…":"poe.ninja estimates"}{feed?" · "+new Date(feed.snapshotAt).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}):""}</small>
 </div>
 <Link className="more" href="/market">View full exchange <ArrowRight size={14}/></Link>
 </Card>;
}

type Balances=Record<string,number>;
type Log={date:string;wealth:number;mirror:number;amounts:Balances};
const options=["divine","exalted","chaos","regal","vaal"];
function Road({compact=false}:{compact?:boolean}){
 const {feed}=usePrices(),key=feed?"exile.road."+feed.league:undefined;
 const [logs,save]=useState<Log[]>([]),[amounts,set]=useState<Balances>({}),[message,notify]=useState("");
 useEffect(()=>{if(!key)return;try{const a:Log[]=JSON.parse(localStorage.getItem(key)||"[]");save(a);set(a.at(-1)?.amounts??{})}catch{notify("Storage unavailable.")}},[key]);
 const price=(id:string)=>id==="divine"?1:feed?.currencies.find(c=>c.id===id)?.price??NaN;
 const mirror=price("mirror"),wealth=options.reduce((n,id)=>n+(amounts[id]?amounts[id]!*price(id):0),0);
 const now=new Date(),date=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
 const prev=logs.filter(l=>l.date<date).at(-1);
 const elapsed=prev?(Date.parse(date)-Date.parse(prev.date))/86400000:0;
 const gain=prev?(wealth-prev.wealth)/elapsed:NaN;
 const percent=100*wealth/mirror;
 function record(){
  if(!key)return;
  const next=[...logs.filter(l=>l.date!==date),{amounts,mirror,wealth,date}].slice(-365);
  try{localStorage.setItem(key,JSON.stringify(next));save(next);window.dispatchEvent(new Event("road"));notify("Saved on this browser for "+date)}catch{notify("Could not save this balance.")}
 }
 return <Card title={compact?"Road to Mirror":"Your currency stash"} icon={<Gem/>} actions={<span className="gold">{fmt(percent)}%</span>}>
 <div className="wealth"><strong>{feed?div(wealth):"—"}</strong> / {feed?div(mirror):"—"}</div>
 <progress max={100} value={Number.isFinite(percent)?Math.min(100,percent):0}/>
 {options.map(id=>{const orb=trackedOrbs.find(o=>o.id===id)!;return <label className="balance" key={id}><img width={28} height={28} alt="" src={currencyIcon(orb.metadataId)}/>{orb.name}
 {compact?<b>{fmt(amounts[id]??0)}</b>:<input type="number" aria-label={orb.name} min="0" step="any" value={amounts[id]??""} placeholder="0" onChange={e=>{notify("");set({...amounts,[id]:Math.max(0,+e.target.value)})}}/>}</label>})}
 {compact?<Link className="more" href="/mirror">Update balances <ArrowRight size={14}/></Link>:<>
 <p className="note">{div(Math.max(0,mirror-wealth))} remaining · {Number.isFinite(gain)?div(gain)+" / day including price changes":"Save on two days to calculate daily gains."}</p>
 <button className="primary" disabled={!Number.isFinite(wealth+mirror)} onClick={record}>Save today’s balance</button><p role="status" className="note">{message||"One snapshot per day on this browser. Saving again replaces today’s entry."}</p></>}
 </Card>
}
function Signals(){
 const {feed}=usePrices();
 const picks=feed!.items.filter(i=>!i.variant&&related(i).length).map(stats).filter(x=>x.day>0).sort((a,b)=>b.day-a.day).slice(0,3);
 return <Card title="Build watch" icon={<Activity/>}><p className="note">Rising items in sample build baskets. Links show exposure, not the cause of a price change.</p>
 {picks.map(({item,day})=><div className="part" key={item.id}><div className="row"><ItemIcon item={item}/>{item.name}<Badge n={day}/></div>
 {related(item).map(b=><Link className="block gold" key={b.id} href={"/builds/"+b.id}>{b.name} ↗</Link>)}</div>)}
 {!picks.length&&<p>No daily increases in tracked baskets.</p>}</Card>
}
export function MarketDashboard({view}:{view:string}){
 const {feed,busy,error,refresh}=usePrices(),home=view==="overview",mirror=view==="mirror";
 return <div className="wrap desk">
 <div className="row headline"><h1>{home?"Economy":mirror?"Road to Mirror":"Market Movers"}</h1>
 <div className="row statusline" data-error={error}><span>{error?(feed?"Stale · refresh failed":"Unavailable"):busy?"Updating":feed?.partial?"Partial feed":"Connected"}</span>{feed&&<time title="Last successful response, not upstream market timestamp">Checked {new Date(feed.snapshotAt).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</time>}<button aria-label="Refresh prices" disabled={busy} onClick={refresh}><RefreshCw size={16}/></button></div></div>
 {home&&<div className="leaguebar"><Coins/><div><b>{feed?.league??"Path of Exile 2"}</b><small>Estimated league end · Mar 11 – Apr 11, 2027</small></div><Link href="/market?view=uniques">Unique prices <ArrowRight size={15}/></Link></div>}
 {error&&<p>Price feed unavailable. {feed?"Showing previous snapshot.":""} <button onClick={refresh}>Retry</button></p>}
 {!feed&&!error&&!home&&<p>Loading league prices…</p>}
 {home&&<><div className="split"><Rates/><Road compact key={feed?.league??"loading"}/></div><QuickExchange/><UniqueTable mode="small"/></>}
 {feed&&<>
 {!home&&(mirror?<div className="split"><div className="stack"><Rates/><History league={feed.league}/></div><Road key={feed.league}/></div>:
 <><UniqueTable mode="full"/><Signals/></>)}
 <small>poe.ninja · {feed.league} · Listing estimates and currency trends. Exchange uses GGG hourly data.</small></>}
 </div>
}
function History({league}:{league:string}){
 const [data,set]=useState<Log[]>([]);
 useEffect(()=>{const load=()=>{try{set(JSON.parse(localStorage.getItem("exile.road."+league)||"[]"))}catch{}};
 load();window.addEventListener("road",load);return()=>window.removeEventListener("road",load)},[league]);
 return <Card title="Daily snapshot"><div className="row"><small>Date</small><small>Wealth</small><small>Mirror price</small></div>
 {!data.length&&<p className="note">Your first saved balance will appear here.</p>}
 {data.slice(-14).reverse().map(d=><div className="row part" key={d.date}><span>{d.date}</span><span>{div(d.wealth)}</span><span>{div(d.mirror)}</span></div>)}</Card>
}
