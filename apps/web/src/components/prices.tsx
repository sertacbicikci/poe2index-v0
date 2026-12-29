"use client";
import { slug } from "@/lib/slug";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {builds,type BuildDefinition} from "@poe2/core";
import {Modal} from "./reference";
import Link from "next/link";

export type Rate={id:string;price:number;series:(number|null)[]};
export type Item=Omit<Rate,"id">&{id:number;name:string;slot:string;base:string;mods:string[];type:string;variant:string;icon:string;count:number};
type Feed={items:Item[];currencies:Rate[];league:string;snapshotAt:string;partial?:boolean};
type Store={feed?:Feed|undefined;league:string;setLeague:(s:string)=>void;busy:boolean;error:boolean;refresh:()=>void;open:(i:Item)=>void};
const Context=createContext<Store>(null!);
export const usePrices=()=>useContext(Context);
export const fmt=(n:number)=>Number.isFinite(n)?n.toLocaleString("en-US",{maximumSignificantDigits:5}):"—";
export const div=(n:number)=>fmt(n)+" Div";
export function series(rate:Pick<Rate,'series'|'price'>){
 const last=rate.series.at(-1);
 return rate.series.map(n=>n==null||last==null||last<=-100?NaN:rate.price*(100+n)/(100+last));
}
export function Prices({children}:{children:ReactNode}){
 const [league,setLeague]=useState(""),[feed,setFeed]=useState<Feed>(),[busy,loading]=useState(true),[error,fail]=useState(false),[seq,tick]=useState(0),[item,open]=useState<Item>();
 useEffect(()=>{
   const controller=new AbortController();loading(true);fail(false);
   fetch("/api/economy/items?league="+encodeURIComponent(league),{signal:controller.signal}).then(async r=>{
    if(!r.ok)throw Error(); const f=await r.json() as Feed;
    if(!controller.signal.aborted)setFeed(f);
   }).catch(()=>{if(!controller.signal.aborted)fail(true)}).finally(()=>{if(!controller.signal.aborted)loading(false)});
   const interval=setInterval(()=>tick(i=>i+1),300000);
   return ()=>{controller.abort();clearInterval(interval)};
 },[league,seq]);
 const active=league&&league!==feed?.league?undefined:feed;
 return <Context.Provider value={{feed:active,league,setLeague,busy,error,refresh:()=>tick(i=>i+1),open}}>
 {children}{item&&active&&<ItemDialog item={item} league={active.league} close={()=>open(undefined)}/>}</Context.Provider>
}

export function Plot({values,second,mini=false,labels,unit=""}:{values:number[];second?:number[];mini?:boolean;labels?:string[];unit?:string}){
 const [focus,set]=useState<number>();
 const all=values.concat(second??[]).filter(Number.isFinite);
 if(!all.length)return <span>—</span>;
 const low=Math.min(...all),high=Math.max(...all),range=high-low||1;
 const x=(i:number)=>4+i*592/Math.max(1,values.length-1), y=(n:number)=>high===low?80:150-(n-low)/range*140;
 const line=(arr:number[],color:string)=><g stroke={color} fill={color}>
 {arr.map((n,i)=>!Number.isFinite(n)?null:<g key={i}>
 {Number.isFinite(arr[i-1])&&<line x1={x(i-1)} x2={x(i)} y1={y(arr[i-1]!)} y2={y(n)} vectorEffect="non-scaling-stroke" strokeWidth={mini?1.4:2}/>}
 {!mini&&<circle cx={x(i)} cy={y(n)} r={focus===i?5:i===arr.length-1?4:1.7}/>}</g>)}</g>;
 const label=(i:number)=>labels?.[i]??(i===values.length-1?"Now":(values.length-1-i)+"d ago");
 return <div className={mini?"tinyplot":"plot"}>
 {!mini&&<div className="axis"><span>{fmt(high)}{unit}</span><span>{fmt(low)}{unit}</span></div>}
 <svg viewBox="0 0 600 160" preserveAspectRatio="none" onPointerLeave={()=>set(undefined)}
 onPointerMove={e=>{if(!mini)set(Math.round((e.clientX-e.currentTarget.getBoundingClientRect().left)/e.currentTarget.clientWidth*(values.length-1)))}}>
 {!mini&&[10,45,80,115,150].map(n=><line key={n} x1="0" x2="600" y1={n} y2={n} stroke="var(--line)"/>)}
 {line(values,mini?"currentColor":"var(--gold)")}{second&&line(second,"var(--blue)")}</svg>
 {!mini&&<><div className="ticks"><span>{label(0)}</span><span>{label(Math.floor(values.length/2))}</span><span>{label(values.length-1)}</span></div>
 {focus!=null&&<small className="tip">{label(focus)} · {fmt(values[focus]!)}{unit}{second&&" / "+fmt(second[focus]!)+unit}</small>}</>}
 </div>
}
export function ItemIcon({item}:{item:Item}){return <img className="loot" width={36} height={36} loading="lazy" decoding="async" src={item.icon} alt=""/>}
function ItemDialog({item,league,close}:{item:Item;league:string;close:()=>void}){
 const [history,store]=useState<{daysAgo:number;value:number;count:number}[]>();
 useEffect(()=>{const ctrl=new AbortController();
 fetch("/api/economy/history?"+new URLSearchParams({league,type:item.type,id:String(item.id)}),{signal:ctrl.signal})
 .then(r=>r.json()).then(data=>{if(!ctrl.signal.aborted)store(data)}).catch(()=>{if(!ctrl.signal.aborted)store([])});return ()=>ctrl.abort()},[league,item]);
 const values=Array.from({length:14},(_,i)=>history?.find(d=>d.daysAgo===13-i)?.value??NaN);
 const labels=values.map((_,i)=>new Date(Date.now()-(13-i)*86400000).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"}));
 const links=related(item);
 return <Modal title={item.name} closeLabel="Close" onClose={close}>
 <div className="row"><ItemIcon item={item}/><span>{item.base} {item.variant}</span><b>{div(item.price)}</b></div>
 <p>14-day price history · {league}</p>
 {!history?"Loading history…":history.length?<><Plot values={values} labels={labels} unit=" Div"/>
 <details><summary>{history.length} of 14 days available · Daily prices</summary>
 {values.map((v,i)=><div className="row" key={i}><span>{labels[i]}</span><span>{Number.isFinite(v)?div(v):"No record"}</span></div>)}</details></>:"Price history unavailable."}
 {!!links.length&&<><p>Related build baskets</p>{links.map(b=><Link key={b.id} className="block" onClick={close} href={"/builds/"+b.id}>{b.name} ↗</Link>)}</>}
 <Link className="block gold" href={"/unique/"+slug(item.name)} onClick={close}>Full price history & variants →</Link>
 <p>poe.ninja · Listing estimates, in Divine Orbs</p></Modal>
}

const sets:Record<string,string[][]>={
 Ranger:[["Widowhail","Goldrim","Wanderlust"],["Windripper","Headhunter","Morior Invictus"]],
 Witch:[["Lifesprig","Goldrim","Wanderlust"],["Ghostwrithe","Atziri's Disdain","Dream Fragments"]],
 Monk:[["Pillar of the Caged God","Goldrim"],["Pillar of the Caged God","Astramentis","Ingenuity"]],
 Sorceress:[["Lifesprig","Wanderlust"],["Call of the Brotherhood","Dream Fragments","Ghostwrithe"]],
 Duelist:[["Greentusk","Goldrim"],["Greentusk","Ryslatha's Coil","Morior Invictus"]],
 Shadow:[["Blackheart","Wanderlust"],["Headhunter","The Fallen Formation"]]
};
function baskets(b:BuildDefinition){
 if(b.id.includes("eviscerate"))return [["Greentusk","Goldrim"],["Greentusk","The Fallen Formation"]];
 if(b.id.includes("leveling"))return b.class==="Ranger"?[["Quill Rain","Goldrim"],["Widowhail","Wanderlust","Thief's Torment"]]:[["Blackheart","Goldrim"],["Wanderlust","Ingenuity"]];
 return sets[b.class]??[];
}
export const related=(i:Item)=>builds.filter(b=>baskets(b).flat().includes(i.name));
export function BuildCost({build,detail=false}:{build:BuildDefinition;detail?:boolean}){
 const [extra,setExtra]=useState<Record<number,string>>({});
 const {feed,open,error}=usePrices(), [stage,change]=useState(1),[amount,set]=useState("1");
 if(!feed)return <small>{error?"Pricing unavailable":"Checking prices…"}</small>;
 const lists=baskets(build).map(names=>names.map(name=>({name,item:feed.items.find(i=>i.name===name&&!i.variant)||feed.items.find(i=>i.name===name)})));
 const selected=lists[stage]??[], budget=Number(amount);
 const total=(list:typeof selected)=>list.reduce((sum,row)=>sum+(row.item?.price??NaN),0);
 const cost=total(selected)+Number(extra[stage]||0);
 return <div className="cost"><div className="badges">{lists.map((list,i)=><span key={i}>{i?"Endgame":"Entry"} · {Number.isFinite(total(list))?div(total(list)):"Missing price"}</span>)}</div>
 <small>Sample Unique baskets · {feed.league}</small>
 {detail&&<><p>These sample baskets use live Unique estimates. Add your remaining gear and gem costs for a full budget.</p>
 <div className="row"><select aria-label="Basket" value={stage} onChange={e=>change(+e.target.value)}><option value="0">Entry</option><option value="1">Endgame</option></select>
 <label>Budget (Div) <input min="0" type="number" step="any" value={amount} onChange={e=>set(e.target.value)}/></label></div>
 <div className="row mt-3"><label>Other costs (Div) <input type="number" min="0" step="any" placeholder="0" value={extra[stage]??""} onChange={e=>setExtra({...extra,[stage]:+e.target.value<0?"0":e.target.value})}/></label>
 <b className="gold">{Number.isFinite(cost)?"Total "+div(cost):"Partial prices"}</b></div>
 {selected.map(({name,item})=>{
 if(!item)return <p key={name}>{name} · Price unavailable</p>;
 const limit=budget-(cost-item.price);
 const alt=feed.items.filter(x=>x.slot===item.slot&&x.name!==name&&x.price<=limit&&!selected.some(s=>s.name===x.name))
 .map(x=>({x,score:x.mods.filter(m=>item.mods.includes(m)).length+(x.base===item.base?1:0)}))
 .sort((a,b)=>b.score-a.score||b.x.price-a.x.price)[0];
 return <div key={name} className="part"><button className="row" onClick={()=>open(item)}><ItemIcon item={item}/>{name} {item.variant}<b>{div(item.price)}</b></button>
 {budget>=0&&cost>budget&&<small>{alt?<button onClick={()=>open(alt.x)}>Swap for {alt.x.name} · {div(alt.x.price)} → total {div(cost-item.price+alt.x.price)}</button>:"No single swap within budget."}</small>}</div>})}
 <small>Alternatives match the equipment slot and prioritize shared stat types. Check skill requirements and unique effects before switching.</small></>}
 </div>
}
