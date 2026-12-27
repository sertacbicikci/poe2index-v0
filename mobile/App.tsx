import React,{useEffect,useMemo,useState,useCallback,useRef} from 'react';
import {ActivityIndicator,ImageBackground,AppState,FlatList,Image,Modal,Pressable,RefreshControl,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg,{Path,Line,Circle} from 'react-native-svg';
import {SITE,get,fmt,rate,convert,change,itemKey,slug,mirrorProgress,positive,trendPercent,type Exchange,type Feed,type Item,type Quote,type Point,type History} from './src/model';

const T={bg:'#0b0d10',panel:'#14171c',line:'#282931',gold:'#eac07a',text:'#f1ece4',muted:'#9c9da8',green:'#76d8a4',red:'#ee8988'};
type Tab='Economy'|'Movers'|'Exchange'|'Saved'|'Forum';
const tabs: {name:Tab;icon:string}[]=[{name:'Economy',icon:'◈'},{name:'Movers',icon:'↗'},{name:'Exchange',icon:'⇄'},{name:'Saved',icon:'☆'},{name:'Forum',icon:'☷'}];
const stored='poe2index.preferences.v1';
import {SitePanel} from './src/SitePanel';
import {Orb} from './src/Orb';
function Label({children}:{children:React.ReactNode}){return <Text style={s.muted}>{children}</Text>}
function Card({children}:{children:React.ReactNode}){return <View style={s.card}>{children}</View>}
function H({children}:{children:React.ReactNode}){return <Text accessibilityRole="header" style={s.heading}>{children}</Text>}
function Chip({label,selected,onPress}:{label:string;selected?:boolean;onPress:()=>void}){return <Pressable accessibilityRole="button" accessibilityState={{selected:!!selected}} onPress={onPress} style={[s.chip,selected&&s.activeChip]}><Text numberOfLines={2} style={[s.chipText,selected&&s.gold]}>{label}</Text></Pressable>}
function Action({label,onPress}:{label:string;onPress:()=>void}){return <Pressable accessibilityRole="button" onPress={onPress} style={s.action}><Text style={s.actionText}>{label}</Text></Pressable>}
function Search({value,onChange,placeholder='Search items…'}:{value:string;onChange:(v:string)=>void;placeholder?:string}){return <TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={T.muted} style={s.input} autoCorrect={false}/>}
function Art({uri}:{uri?:string}){const [bad,setBad]=useState(false);useEffect(()=>setBad(false),[uri]);return <View style={s.art}>{uri&&!bad&&/^https:\/\//i.test(uri)?<Image source={{uri}} style={{width:43,height:43}} resizeMode="contain" onError={()=>setBad(true)}/>:<Text style={s.gold}>◇</Text>}</View>}
function directionColor(delta:number|null) {
 return delta===null||delta===0?T.muted:delta>0?T.green:T.red;
}
function Chart({values,color=T.gold,height=82,directional=false}:{values:(number|null)[];color?:string;height?:number;directional?:boolean}){
 const valid=values.filter((n):n is number=>typeof n==='number'&&Number.isFinite(n));if(!valid.length)return <Label>No recorded prices.</Label>;
 const low=Math.min(...valid),high=Math.max(...valid),range=high-low||1;
 const x=(i:number)=>8+i*284/Math.max(1,values.length-1), y=(n:number)=>high===low?50:90-(n-low)/range*80;
 const value=(i:number)=>{const n=values[i];return typeof n==='number'&&Number.isFinite(n)?n:null;};
 const shade=(i:number)=>{if(!directional)return color;const a=value(i),b=value(i-1);return a===null||b===null?T.muted:directionColor(a-b);};
 let path='',connected=false;
 values.forEach((v,i)=>{if(v===null||!Number.isFinite(v)){connected=false;return}path+=(connected?' L':' M')+x(i)+' '+y(v);connected=true;});
 return <View><View style={s.row}><Label>{fmt(high)}</Label><Label>{fmt(low)}</Label></View>
 <Svg width="100%" height={height} viewBox="0 0 300 100" preserveAspectRatio="none">
 {[10,50,90].map(n=><Line key={n} x1={0} y1={n} x2={300} y2={n} stroke={T.line}/>)}
 {directional?values.map((v,i)=>{const a=value(i-1),b=value(i);return a===null||b===null?null:<Line key={'segment'+i} x1={x(i-1)} y1={y(a)} x2={x(i)} y2={y(b)} stroke={shade(i)} strokeWidth={2.7} strokeLinecap="round"/>}):<Path d={path} fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round"/>}
 {values.map((v,i)=>v===null||!Number.isFinite(v)?null:<Circle key={'point'+i} cx={x(i)} cy={y(v)} r={2.2} fill={shade(i)}/>)}
 </Svg></View>
}
function PairLabel({left,right,leftLabel,rightLabel,quotes=[]}:{left:string;right:string;leftLabel:string;rightLabel:string;quotes?:Quote[]}){
 return <View style={s.pairLabel}>
 <View style={s.pairUnit}><Orb id={left} quote={quotes.find(q=>q.id===left)} size={20}/><Text style={s.pairText} numberOfLines={1} adjustsFontSizeToFit>{leftLabel}</Text></View>
 <Text style={s.pairSlash}>/</Text>
 <View style={s.pairUnit}><Orb id={right} quote={quotes.find(q=>q.id===right)} size={20}/><Text style={s.pairText} numberOfLines={1} adjustsFontSizeToFit>{rightLabel}</Text></View>
 </View>;
}
function useFeed(league:string,rev:number){
 const [exchange,setExchange]=useState<Exchange>();const [feed,setFeed]=useState<Feed>();const [busy,setBusy]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();let active=true;setBusy(true);setError('');const query=league?'?league='+encodeURIComponent(league):'';
 const timeout=setTimeout(()=>controller.abort(),35000);
 const exchangeRequest=get<Exchange>('/api/economy'+query,controller.signal).then(v=>{if(!v.league||!v.divineQuotes?.length||(league&&v.league!==league))throw Error('Exchange unavailable');if(active)setExchange(v);return v;});
 const itemRequest=exchangeRequest.catch(()=>undefined).then(v=>get<Feed>('/api/economy/items?league='+encodeURIComponent(league||v?.league||''),controller.signal)).then(v=>{if(!Array.isArray(v.items)||!v.items.length||(league&&v.league!==league))throw Error('Items unavailable');if(active)setFeed(v);return v;});
 void Promise.allSettled([exchangeRequest,itemRequest]).then(([a,b])=>{if(active){setError([a.status==='rejected'?'Currency exchange unavailable.':'',b.status==='rejected'?'Unique prices unavailable.':''].filter(Boolean).join(' '));setBusy(false);}clearTimeout(timeout);});
 return()=>{active=false;controller.abort();clearTimeout(timeout)};
 },[league,rev]);
 const ex=exchange&&(!league||exchange.league===league)?exchange:undefined;
 const items=feed&&(!league||feed.league===league)&&(!ex||ex.league===feed.league)?feed:undefined;
 return {exchange:ex,feed:items,busy,error};
}
function Trends({league,revision,quotes}:{league:string;revision:number;quotes:Quote[]}){
 const [period,setPeriod]=useState('7D'),[metric,setMetric]=useState<'exalted'|'mirror'>('exalted'),[state,setState]=useState<{key:string;points:Point[];error:boolean}>();const key=league+'/'+period+'/'+revision;
 useEffect(()=>{if(!league)return;let live=true;const ctrl=new AbortController();const timeout=setTimeout(()=>ctrl.abort(),55000);get<{points:Point[];league:string}>('/api/economy/hourly?'+new URLSearchParams({league,period}),ctrl.signal).then(v=>{if(!Array.isArray(v.points)||v.league!==league)throw Error();if(live)setState({key,points:v.points,error:false});}).catch(()=>{if(live)setState({key,points:[],error:true})}).finally(()=>clearTimeout(timeout));return()=>{live=false;clearTimeout(timeout);ctrl.abort();};},[league,period,revision,key]);
 const values=state?.key===key?state.points.map(p=>p[metric]):[];
 const delta=trendPercent(values);
 return <Card><View style={[s.wrap,{alignItems:"center",justifyContent:"space-between"}]}><H>Currency trends</H><View style={s.wrap}>{['24H','3D','7D'].map(p=><Chip key={p} label={p} selected={p===period} onPress={()=>setPeriod(p)}/>)}</View></View>
 <View style={s.metricChoices}>{(['exalted','mirror'] as const).map(id=><Pressable key={id} accessibilityRole="button" accessibilityState={{selected:metric===id}} accessibilityLabel={id==='exalted'?'Exalts per Divine':'Divines per Mirror'} style={[s.metricChoice,metric===id&&s.activeChip]} onPress={()=>setMetric(id)}>
 <PairLabel left={id==='exalted'?'exalted':'divine'} right={id==='exalted'?'divine':'mirror'} leftLabel={id==='exalted'?'Exalts':'Divines'} rightLabel={id==='exalted'?'Divine':'Mirror'} quotes={quotes}/>
 </Pressable>)}</View>
 {!league?<Label>Waiting for league data.</Label>:state?.key!==key?<ActivityIndicator color={T.gold}/>:state.error?<Label>History unavailable. Pull down to retry.</Label>:<>
 <View style={s.row}><Text style={s.big}>{fmt(values.at(-1))}</Text>
 <View style={[s.trendBadge,{backgroundColor:delta!==null&&delta>0?'#153127':delta!==null&&delta<0?'#381f24':'#22252a'}]}><Text style={{fontSize:13,fontWeight:'700',color:directionColor(delta)}}>{delta===null?'—':(delta>0?'▲ +':delta<0?'▼ ':'')+fmt(delta)+'%'}</Text><Label>{period}</Label></View></View>
 <Chart values={values} directional/>
 </>}
 <Label>GGG exchange snapshots • Missing points are not estimated.</Label></Card>
}
function ItemRow({item,onOpen,saved,onSave,days=1}:{item:Item;onOpen:()=>void;saved:boolean;onSave:()=>void;days?:number}){const delta=change(item,days);return <View style={s.itemRow}><Pressable accessibilityRole="button" onPress={onOpen} style={s.itemMain}><Art uri={item.icon}/><View style={{flex:1}}><Text style={s.itemName} numberOfLines={2}>{item.name}</Text><Label>{item.variant||item.base||item.slot||'Unique'}</Label></View><View style={{alignItems:'flex-end'}}><Text style={s.price}>{fmt(item.price)} Div</Text><Text style={{color:delta===null?T.muted:delta>=0?T.green:T.red,fontSize:12}}>{delta===null?'—':(delta>=0?'+':'')+fmt(delta)+'%'}</Text></View></Pressable><Pressable onPress={onSave} accessibilityRole="button" accessibilityLabel={saved?'Remove from watchlist':'Add to watchlist'} style={s.star}><Text style={{color:saved?T.gold:T.muted,fontSize:24}}>{saved?'★':'☆'}</Text></Pressable></View>}
function Detail({item,league,onClose,saved,onSave,website}:{item:Item;league:string;website:(path:string)=>void;onClose:()=>void;saved:boolean;onSave:()=>void}){
 const [history,setHistory]=useState<History|null>(null);const [failed,setFailed]=useState(false);
 useEffect(()=>{let live=true;const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),15000);get<History>('/api/economy/history?'+new URLSearchParams({league,id:String(item.id),type:item.type}),ctrl.signal).then(v=>{if(!Array.isArray(v))throw Error();if(live)setHistory(v);}).catch(()=>{if(live)setFailed(true)}).finally(()=>clearTimeout(timer));return()=>{live=false;clearTimeout(timer);ctrl.abort()};},[item.id,item.type,league]);
 return <Modal visible animationType="slide" onRequestClose={onClose}><SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.content}><View style={s.row}><H>Item details</H><Chip label="Close" onPress={onClose}/></View><Card><View style={s.row}><Art uri={item.icon}/><View style={{flex:1}}><H>{item.name}</H><Label>{item.variant||item.base||'Unique item'}</Label></View></View><Text style={s.big}>{fmt(item.price)} Div</Text><Label>{league} • {fmt(item.count)} listings</Label><Action label={saved?'Remove from watchlist':'Add to watchlist'} onPress={onSave}/></Card><Card><H>14-day price history</H>{failed?<Label>History could not be loaded.</Label>:history===null?<ActivityIndicator color={T.gold}/>:<Chart values={Array.from({length:14},(_,i)=>history.find(d=>d.daysAgo===13-i)?.value??null)}/>}<Label>poe.ninja listing estimates in Divine Orbs.</Label></Card><Action label="Full item page & community discussions" onPress={()=>website('/unique/'+slug(item.name))}/></ScrollView></SafeAreaView></Modal>
}
function Converter({quotes}:{quotes:Quote[]}){
 const available=quotes.filter(q=>rate(q)!==null);const [from,setFrom]=useState('divine'),[to,setTo]=useState('exalted'),[amount,setAmount]=useState('1'),[choosing,setChoosing]=useState<'from'|'to'|null>(null),[query,setQuery]=useState('');
 const a=available.find(q=>q.id===from),b=available.find(q=>q.id===to);const value=amount.trim()?Number(amount.replace(',','.')):NaN;
 return <Card><H>Quick currency exchange</H><Label>Amount to convert</Label><TextInput accessibilityLabel="Amount" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} style={s.input}/><View style={s.row}><View style={{flex:1}}><Pressable style={[s.chip,{gap:3}]} onPress={()=>{setQuery('');setChoosing('from')}}><Orb quote={a} id={from}/><Text style={s.chipText} numberOfLines={2}>{a?.name||'Choose currency'}</Text></Pressable></View><Chip label="⇄" onPress={()=>{setFrom(to);setTo(from)}}/><View style={{flex:1}}><Pressable style={[s.chip,{gap:3}]} onPress={()=>{setQuery('');setChoosing('to')}}><Orb quote={b} id={to}/><Text style={s.chipText} numberOfLines={2}>{b?.name||'Choose currency'}</Text></Pressable></View></View><Text style={s.big}>{fmt(convert(value,a,b))}</Text><Label>{b?.name||'Select a currency'} • Estimated from latest GGG snapshot</Label><Modal visible={choosing!==null} animationType="slide" onRequestClose={()=>setChoosing(null)}><SafeAreaView style={s.safe}><View style={s.content}><View style={s.row}><H>Select currency</H><Chip label="Close" onPress={()=>setChoosing(null)}/></View><Search value={query} onChange={setQuery} placeholder="Search currencies…"/></View><FlatList data={available.filter(q=>q.name.toLowerCase().includes(query.toLowerCase()))} keyExtractor={q=>q.id} renderItem={({item})=><Pressable style={s.itemRow} onPress={()=>{if(choosing==='from')setFrom(item.id);else setTo(item.id);setChoosing(null)}}><Art uri={item.iconUrl}/><Text style={s.itemName}>{item.name}</Text></Pressable>} ListEmptyComponent={<Label>No available currencies.</Label>}/></SafeAreaView></Modal></Card>
}
function Mirror({price,saved,setSaved}:{price:number|null;saved:string;setSaved:(s:string)=>void}){const progress=mirrorProgress(saved.trim()?Number(saved.replace(',','.')):0,price);return <Card><View style={s.row}><View style={{flexDirection:"row",alignItems:"center",gap:5,flexShrink:1}}><Orb id="mirror"/><H>Road to Mirror</H></View><Text style={s.price}>{fmt(price)} Div</Text></View><View style={s.row}><Label>Divines saved</Label><TextInput accessibilityLabel="Divines saved" keyboardType="decimal-pad" style={[s.input,{flex:1,textAlign:'right'}]} value={saved} onChangeText={setSaved}/></View><View style={s.track}><View style={[s.fill,{width:`${progress?.percent??0}%` as `${number}%`}]}/></View><View style={s.row}><Label>{fmt(progress?.percent)}%</Label><Label>{fmt(progress?.remaining)} Div remaining</Label></View></Card>}
function Main(){
 const [page,website]=useState('');


 const [tab,setTab]=useState<Tab>('Economy'),[league,setLeague]=useState(''),[rev,bump]=useState(0),[query,setQuery]=useState(''),[sort,setSort]=useState<'gainers'|'crash'|'activity'>('gainers'),[days,setDays]=useState(1),[saved,setSaved]=useState<string[]>([]),[balance,setBalance]=useState('0'),[ready,setReady]=useState(false),[detail,setDetail]=useState<Item>(),[limit,setLimit]=useState(45),[leagueOpen,setLeagueOpen]=useState(false);
 const {exchange,feed,busy,error}=useFeed(league,rev);const currentLeague=exchange?.league||feed?.league||league;const quotes=exchange?.divineQuotes||[];
 const refresh=useCallback(()=>bump(n=>n+1),[]);
 useEffect(()=>{let active=true;AsyncStorage.getItem(stored).then(v=>{if(active&&v){const p=JSON.parse(v);if(Array.isArray(p.saved))setSaved(p.saved.filter((x:unknown)=>typeof x==='string'));if(typeof p.balance==='string')setBalance(p.balance);if(typeof p.league==='string')setLeague(p.league);}}).catch(()=>{}).finally(()=>{if(active)setReady(true)});return()=>{active=false}},[]);
 useEffect(()=>{if(ready)void AsyncStorage.setItem(stored,JSON.stringify({saved,balance,league})).catch(()=>{});},[saved,balance,league,ready]);
 useEffect(()=>{const timer=setInterval(refresh,300000);const sub=AppState.addEventListener('change',v=>{if(v==='active')refresh()});return()=>{clearInterval(timer);sub.remove()}},[refresh]);
 const toggle=(item:Item)=>{const k=currentLeague+':'+itemKey(item);setSaved(v=>v.includes(k)?v.filter(x=>x!==k):[...v,k])};
 const watched=(item:Item)=>saved.includes(currentLeague+':'+itemKey(item));
 const items=useMemo(()=>{let list=(feed?.items??[]).filter(i=>positive(i.price)&&i.name&&i.name.toLowerCase().includes(query.toLowerCase()));if(tab==='Saved')return list.filter(i=>saved.includes(currentLeague+':'+itemKey(i)));if(tab==='Movers'){list=list.filter(i=>i.count>=5);if(sort==='activity')return list.sort((a,b)=>b.count-a.count);return list.filter(i=>{const v=change(i,days);return v!==null&&(sort==='gainers'?v>0:v<0)}).sort((a,b)=>sort==='gainers'?change(b,days)!-change(a,days)!:change(a,days)!-change(b,days)!);}return list;},[feed,query,tab,sort,days,saved,currentLeague]);
 const switchTab=(next:Tab)=>{website('');setTab(next);setQuery('');setLimit(45);};
 const mirror=rate(quotes.find(q=>q.id==='mirror'));const mirrorPrice=mirror===null?null:1/mirror;
 return <SafeAreaView style={s.safe}><StatusBar style="light"/>{page||tab==='Forum'?<SitePanel key={page||'/forum'} path={page||'/forum'} close={()=>switchTab(tab==='Forum'?'Economy':tab)}/>:<>
 <View style={s.header}><View style={{flexDirection:'row',alignItems:'center',gap:8}}><Image source={require('./assets/icon.png')} style={{width:36,height:36}}/><Text style={s.brand}>PoE2<Text style={s.gold}>Index</Text></Text></View><Chip label={currentLeague||'Select league'} onPress={()=>setLeagueOpen(true)}/></View>
<ScrollView key={tab} refreshControl={<RefreshControl refreshing={busy} onRefresh={refresh} tintColor={T.gold} colors={[T.gold]}/>} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
 {<View style={s.status}><Label>{busy?'Refreshing market data…':error?'Refresh incomplete':'Market snapshot'}{exchange?.snapshotAt?' · '+new Date(exchange.snapshotAt).toLocaleString():''}</Label>{!!error&&<Text style={s.warning}>{error} {feed||exchange?'Last available data shown.':''}</Text>}{feed?.partial&&<Label>Some item categories are unavailable.</Label>}</View>}
 {tab==='Economy'&&<><ImageBackground source={require('./assets/wraeclast-eclipse.webp')} resizeMode="cover" style={{borderRadius:14,overflow:'hidden',backgroundColor:T.panel}}>
<View style={{padding:12,paddingTop:34,gap:10,backgroundColor:'rgba(5,7,10,0.35)'}}>
<Text style={{fontSize:24,color:T.text,fontWeight:'700',textShadowColor:'#000',textShadowRadius:5}}>Economy</Text>
<View style={s.stats}>{(['exalted','mirror'] as const).map(id=>{
 const q=quotes.find(x=>x.id===id);
 return <View style={s.stat} key={id}>
 <PairLabel left={id==='mirror'?'divine':'exalted'} right={id==='mirror'?'mirror':'divine'} leftLabel={id==='mirror'?'Divines':'Exalts'} rightLabel={id==='mirror'?'Mirror':'Divine'} quotes={quotes}/>
 <Text adjustsFontSizeToFit numberOfLines={1} style={s.big}>{fmt(id==='mirror'?mirrorPrice:rate(q))}</Text></View>
})}</View></View></ImageBackground>
<View style={{flexDirection:'row',justifyContent:'space-evenly',alignItems:'center',backgroundColor:T.panel,borderRadius:10,paddingVertical:6}}>
 {['divine','exalted','chaos','regal','vaal'].map(id=>{
 const orb=quotes.find(q=>q.id===id);
 return <Pressable key={id} accessibilityRole="button" accessibilityLabel={orb?.name||id} style={{flex:1,alignItems:'center',gap:2}} onPress={()=>{switchTab('Exchange');setQuery(orb?.name||id)}}>
 <Orb id={id} quote={orb} size={31}/><Text style={{fontSize:11,color:T.muted,textTransform:'capitalize'}}>{id}</Text></Pressable>})}</View>
 <Trends league={currentLeague} revision={rev} quotes={quotes}/>
<Mirror price={mirrorPrice} saved={balance} setSaved={setBalance}/>
<Converter quotes={quotes}/><View style={s.wrap}>{[['Builds','/builds'],['Price alerts','/market?view=alerts'],['Account','/community#member-access']].map(([name,path])=><Chip key={path} label={name!} onPress={()=>website(path!)}/>)}</View><H>Unique prices</H><Search value={query} onChange={setQuery}/></>}
 {tab==='Movers'&&<><H>Market Movers</H><Label>Daily snapshot price movement · minimum 5 listings. Missing periods are not estimated.</Label><View style={s.wrap}><Chip label="Top Gainers" selected={sort==='gainers'} onPress={()=>setSort('gainers')}/><Chip label="Market Crash" selected={sort==='crash'} onPress={()=>setSort('crash')}/><Chip label="Most Listed" selected={sort==='activity'} onPress={()=>setSort('activity')}/></View><View style={s.wrap}><Chip label="24H" selected={days===1} onPress={()=>setDays(1)}/><Chip label="3D" selected={days===3} onPress={()=>setDays(3)}/><Chip label="7D" selected={days===7} onPress={()=>setDays(7)}/></View><Search value={query} onChange={setQuery}/><Chip label="Why the Spike? · Community notes" onPress={()=>website('/movers')}/></>}
 {tab==='Exchange'&&<><H>Currency Exchange</H><Converter quotes={quotes}/><H>Exchange rates</H><Search value={query} onChange={setQuery} placeholder="Search currencies…"/>{quotes.filter(q=>q.name.toLowerCase().includes(query.toLowerCase())).slice(0,limit).map(q=><View key={q.id} style={s.itemRow}><Art uri={q.iconUrl}/><View style={{flex:1}}><Text style={s.itemName}>{q.name}</Text><Label>Units per Divine</Label></View><Text style={s.price}>{fmt(rate(q))}</Text></View>)}{quotes.filter(q=>q.name.toLowerCase().includes(query.toLowerCase())).length>limit&&<Action label="Load more currencies" onPress={()=>setLimit(n=>n+45)}/>}<Label>Source: GGG Currency Exchange.</Label></>}
 {tab==='Saved'&&<><H>Watchlist</H><Label>Saved items are stored on this device, separately for each league.</Label>{!items.length&&<Card><Label>{saved.length?'No saved items with available prices in this league.':'Tap the star next to any unique item to add it here.'}</Label><Action label="Browse unique items" onPress={()=>switchTab('Economy')}/></Card>}</>}
 {(tab==='Economy'||tab==='Movers'||tab==='Saved')&&<>{!items.length&&tab!=='Saved'&&<Label>{busy?'Loading market data…':feed?(tab==='Movers'?'No matching items or insufficient history for this period.':'No matching items.'):'Prices are unavailable. Pull down to retry.'}</Label>}{items.slice(0,limit).map(item=><ItemRow key={itemKey(item)} item={item} days={tab==='Movers'?days:1} onOpen={()=>setDetail(item)} saved={watched(item)} onSave={()=>toggle(item)}/>)}{items.length>limit&&<Action label="Load more items" onPress={()=>setLimit(n=>n+45)}/>}<Label>Source: poe.ninja • Listing estimates in Divine Orbs.</Label></>}
 </ScrollView></>}<View style={s.bottom}>{tabs.map(t=><Pressable key={t.name} accessibilityRole="tab" accessibilityState={{selected:tab===t.name}} onPress={()=>switchTab(t.name)} style={s.tab}><Text style={{color:tab===t.name?T.gold:T.muted,fontSize:23}}>{t.icon}</Text><Text style={{fontSize:11,color:tab===t.name?T.gold:T.muted}}>{t.name}</Text></Pressable>)}</View>
 {detail&&<Detail website={path=>{setDetail(undefined);website(path)}} key={itemKey(detail)} item={detail} league={currentLeague} onClose={()=>setDetail(undefined)} saved={watched(detail)} onSave={()=>toggle(detail)}/>}
 <Modal visible={leagueOpen} animationType="slide" onRequestClose={()=>setLeagueOpen(false)}><SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.content}><View style={s.row}><H>Select league</H><Chip label="Close" onPress={()=>setLeagueOpen(false)}/></View><Chip label="Current league (automatic)" selected={!league} onPress={()=>{setLeague('');setLeagueOpen(false)}}/>{(exchange?.leagues??[]).map(l=><Chip key={l} label={l} selected={currentLeague===l} onPress={()=>{setLeague(l);setDetail(undefined);setLeagueOpen(false)}}/>)}</ScrollView></SafeAreaView></Modal>
 </SafeAreaView>
}
export default function App(){return <SafeAreaProvider><Main/></SafeAreaProvider>}
const s=StyleSheet.create({
 pairLabel:{flexDirection:'row',alignItems:'center',gap:3,minWidth:0},
 pairUnit:{flexDirection:'row',alignItems:'center',gap:2,flexShrink:1,minWidth:0},
 pairText:{fontSize:11,color:T.text,flexShrink:1,fontWeight:'600'},
 pairSlash:{fontSize:11,color:T.muted},
 metricChoices:{flexDirection:'row',gap:6},
 metricChoice:{flex:1,minWidth:0,borderWidth:1,borderColor:T.line,borderRadius:9,padding:6,minHeight:38,justifyContent:'center',alignItems:'center'},
 trendBadge:{borderRadius:8,paddingHorizontal:8,paddingVertical:3,flexDirection:'row',alignItems:'center',gap:6},
 
 safe:{flex:1,backgroundColor:T.bg},header:{paddingHorizontal:12,paddingVertical:6,borderBottomWidth:1,borderColor:T.line,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},brand:{fontSize:21,fontWeight:'800',color:T.text},gold:{color:T.gold},content:{padding:12,gap:10,paddingBottom:24,width:"100%",maxWidth:680,alignSelf:"center"},card:{backgroundColor:T.panel,borderColor:T.line,borderWidth:1,borderRadius:13,padding:12,gap:8},heading:{color:T.text,fontWeight:'700',fontSize:17},muted:{color:T.muted,fontSize:12,lineHeight:18},big:{fontSize:21,fontWeight:'800',color:T.gold},price:{fontSize:14,fontWeight:'700',color:T.gold},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:9},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{minHeight:42,paddingHorizontal:9,paddingVertical:9,borderWidth:1,borderColor:T.line,borderRadius:9,alignItems:'center',justifyContent:'center',flexShrink:1},activeChip:{borderColor:T.gold,backgroundColor:'#30281d'},chipText:{color:T.text,fontSize:12,fontWeight:'600',textAlign:'center'},action:{backgroundColor:T.gold,borderRadius:9,minHeight:44,alignItems:'center',justifyContent:'center',padding:12},actionText:{color:T.bg,fontSize:14,fontWeight:'700',textAlign:'center'},input:{borderWidth:1,borderColor:T.line,backgroundColor:T.bg,color:T.text,paddingHorizontal:12,paddingVertical:11,borderRadius:8,fontSize:15,minHeight:44},status:{gap:3},warning:{color:T.red,fontSize:12},stats:{flexDirection:'row',gap:10},stat:{backgroundColor:'rgba(10,12,16,0.85)',borderColor:T.line,borderWidth:1,borderRadius:12,padding:9,flex:1,gap:4},art:{width:46,height:46,alignItems:'center',justifyContent:'center',backgroundColor:'#1b1d23',borderWidth:1,borderColor:T.line,borderRadius:8},itemRow:{flexDirection:'row',alignItems:'center',gap:8,borderBottomWidth:1,borderColor:T.line,paddingVertical:9,minHeight:61},itemMain:{flex:1,flexDirection:'row',alignItems:'center',gap:9},itemName:{color:T.text,fontSize:14,fontWeight:'600'},star:{padding:8,minWidth:40,alignItems:'center'},bottom:{flexDirection:'row',backgroundColor:T.panel,borderTopWidth:1,borderColor:T.line,paddingTop:6,paddingBottom:5},tab:{flex:1,alignItems:'center',gap:3,minHeight:48,justifyContent:'center'},track:{height:8,borderRadius:8,backgroundColor:T.line,overflow:'hidden'},fill:{height:8,backgroundColor:T.gold,borderRadius:8}
});
