import inventory from './venues.json'
import history from './history.json'
import former from './eras.json'
export const sports = ['NFL','MLB','NBA','NHL','CFB','CBB'] as const
export type Sport = typeof sports[number]
export const colors: Record<Sport,string>={NFL:'#2768ef',MLB:'#f04754',NBA:'#ff8526',NHL:'#0ab1cf',CFB:'#8753ea',CBB:'#11ae78'}
export const leagues:Record<Sport,string>={NFL:'NFL',MLB:'MLB',NBA:'NBA',NHL:'NHL',CFB:'College football',CBB:'College basketball'}
export const kinds={game:'Game',concert:'Concert',event:'Other event',stop:'Just visited'}
export const contexts=['Game','Home game','Neutral site','Preseason','Postseason','All-Star game','Exhibition'] as const
export type Kind=keyof typeof kinds
export type Category='active'|'historical'|'neutral'
export const categories={active:'Active',historical:'Historical',neutral:'Special event'}
export type Team={name:string,league:Sport,gender:string,conference:string,capacity:number,former?:boolean,current?:string}
export type Venue={id:string,name:string,city:string,state:string,region:string,lat:number,lon:number,opened:string,url:string,photo?:string,credit?:string[],teams:Team[],keywords:string,category?:Category,related?:string,personal?:boolean}
export type Regular={from:string,to:string,holder:boolean}
export type Visit={id:string,venue:string,kind:Kind,date:string,note:string,teams:string[],updated:number,context?:string|null,regular?:Regular|null}
// Keep preexisting journal keys stable when cleaning display names.
export const teamKey=(t:Team)=>[t.league,t.league==='CBB'&&t.name==='Louisiana–Monroe'?'[ '+t.name:t.name,t.gender].join('|')
export const teamName=(t:Team)=>t.name+(t.gender?' · '+t.gender+'’s basketball':'')
export const activeVenues=(inventory as Venue[]).map(v=>({...v,teams:v.teams.map(t=>({...t,name:t.name.replace(/^\[ /,'')}))}))
export const allTeams=new Map(activeVenues.flatMap(v=>v.teams.map(t=>[teamKey(t),t] as const)))
export const currentTeams=[...allTeams.keys()]
export const franchise=new Map(currentTeams.map(k=>[k,k]))
for(const [league,entries] of Object.entries(former)){
 for(const [name,newName] of Object.entries(entries)){
  const t={league:league as Sport,name,gender:'',conference:'',capacity:0,former:true,current:newName.startsWith('~')?'':newName}
  const key=teamKey(t)
  allTeams.set(key,t)
  franchise.set(key,newName?[league,newName,''].join('|'):key)
 }
}
export const category=(v:Venue)=>v.category||'active'
export const blankTeam=(league:Sport):Team=>({name:'',league,capacity:0,gender:'',conference:''})
export const extras=history.map(({clubs,capacity,...entry})=>({
 ...entry,category:entry.category as Category,teams:clubs.flatMap(([sport,name])=>{
  const genders=sport==='CBB'&&name?['Men','Women']:['']
  return genders.flatMap(gender=>{
   const t=allTeams.get(teamKey({league:sport as Sport,capacity:0,conference:'',name,gender}))
   return name&&!t?[]:[{...(t||blankTeam(sport as Sport)),capacity:capacity||0,conference:''}]
  })
 })
})) as Venue[]
export const venues=[...activeVenues,...extras]
export const byID=new Map(venues.map(v=>[v.id,v]))
for(const v of extras)if(v.related){const other=byID.get(v.related);if(other)other.related=v.id}
const nicknames:Record<string,string>={
 'Spectrum Center':'Charlotte Bobcats Arena Time Warner Cable Arena',
 'Smoothie King Center':'New Orleans Hornets New Orleans Arena',
 'Mercedes-Benz Stadium':'SEC Championship Peach Bowl',
 'State Farm Arena':'Atlanta Thrashers Philips Arena',
 'Progressive Field':'Cleveland Indians Jacobs Field',
 'Rocket Arena':'Gund Arena Quicken Loans Arena Cavaliers',
 'MetLife Stadium':'Meadowlands Jets Giants',
 'Coors Field':'Denver Rockies',
 'LoanDepot Park':'Marlins Park',
 'Angel Stadium':'California Angels Anaheim Angels',
 'Northwest Stadium':'Washington Football Team Washington Redskins FedExField',
 'EverBank Stadium':'Gator Bowl Alltel Stadium',
 'Delta Center':'Utah Hockey Club'
}
export const oldTenants:Record<string,string[]>={
 'Spectrum Center':['NBA|Charlotte Bobcats|'],'State Farm Arena':['NHL|Atlanta Thrashers|'],
 'Progressive Field':['MLB|Cleveland Indians|'],'Smoothie King Center':['NBA|New Orleans Hornets|'],
 'Northwest Stadium':['NFL|Washington Redskins|','NFL|Washington Football Team|'],
 'Angel Stadium':['MLB|California Angels|','MLB|Anaheim Angels|'],'Delta Center':['NHL|Utah Hockey Club|'],
 'Tropicana Field':['MLB|Tampa Bay Devil Rays|']
}
export const areas=[...new Map([...venues.map(v=>[v.state,v.region] as const),['AK','Alaska'] as const,['SK','Saskatchewan'] as const,['NB','New Brunswick'] as const,['NS','Nova Scotia'] as const,['NL','Newfoundland and Labrador'] as const,['PE','Prince Edward Island'] as const]).entries()].sort((a,b)=>a[1].localeCompare(b[1]))
export function unique<T>(items:T[]){return [...new Set(items)]}
export const sportsAt=(v:Venue)=>unique(v.teams.map(t=>t.league))
export const tenants=(v:Venue)=>[...new Map(v.teams.map(t=>[t.name+t.league,t])).values()]
export const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’.ʻ]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
export function venueText(v:Venue){
 return normalize([v.name,v.city,v.state,v.region,v.keywords,nicknames[v.name]||'',...v.teams.map(t=>[t.name,t.league,t.conference,t.gender,leagues[t.league]].join(' '))].join(' '))
}
export const keywords=new Map(venues.map(v=>[v.id,venueText(v)]))
export const teamIndex=new Map([...allTeams].map(([k,t])=>[k,normalize([teamName(t),t.current,t.league,leagues[t.league],t.conference,t.league==='CBB'?'CBB':t.league==='CFB'?'football':''].join(' '))]))
for(const v of activeVenues)for(const t of v.teams)if(t.league==='CBB'||t.league==='CFB'){
 const key=teamKey(t);teamIndex.set(key,teamIndex.get(key)+' '+normalize(v.keywords))
}
export const matches=(text:string,words:string[])=>words.every(word=>text.includes(word))
export const pct=(a:number,b:number)=>+(100*a/Math.max(b,1)).toFixed(1)+'%'
export const place=(v:Venue)=>v.city+', '+v.state
export function getStats(log:Visit[],checks:string[]=[],custom:Venue[]=[]){
 const visited=new Set(log.map(v=>v.venue))
 const complete=[...venues,...custom].filter(v=>visited.has(v.id))
 const list=complete.filter(v=>category(v)==='active')
 const fromVisits=new Set(log.filter(l=>l.kind==='game').flatMap(l=>l.teams))
 const seen=new Set([...fromVisits,...checks].filter(k=>allTeams.has(k)))
 const groups=new Set([...seen].map(k=>franchise.get(k)!))
 const breakdown=sports.map(s=>{
  const possible=activeVenues.filter(v=>sportsAt(v).includes(s))
  const teams=currentTeams.filter(k=>k.startsWith(s+'|'))
  const hits=possible.filter(v=>visited.has(v.id)).length
  return {s,hits,count:possible.length,percent:pct(hits,possible.length),teams:teams.filter(k=>groups.has(k)).length,ever:[...groups].filter(k=>k.startsWith(s+'|')).length,totalTeams:teams.length}
 })
 const most=Math.max(...breakdown.map(b=>b.ever))
 return {visited,list,complete,seen,groups,fromVisits,breakdown,most,top:most?breakdown.filter(b=>b.ever===most).map(b=>b.s):[],regions:unique(complete.map(v=>v.state)).length,visits:log.length,percent:pct(list.length,activeVenues.length)}
}
export type Stats=ReturnType<typeof getStats>
