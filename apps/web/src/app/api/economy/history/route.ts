export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id=params.get("id") || "", type=params.get("type") || "", league=params.get("league") || "";
  if(!/^\d{1,10}$/.test(id)||!/^Unique(Weapons|Armours|Accessories|Flasks|Charms|Jewels|SanctumRelics|Tablets)$/.test(type)||!league||league.length>100) return new Response(null,{status:400});
  try {
    const response=await fetch("https://poe.ninja/poe2/api/economy/stash/current/item/history?"+new URLSearchParams({league,type,id}),{next:{revalidate:900},signal:AbortSignal.timeout(10000)});
    if(!response.ok) throw Error();
    const days: {daysAgo:number;value:number;count:number}[]=await response.json();
    return Response.json(days.filter(d=>d.daysAgo>=0&&d.daysAgo<14&&d.value>0),{headers:{"Cache-Control":"public,max-age=600"}});
  } catch {return Response.json([],{status:502});}
}
