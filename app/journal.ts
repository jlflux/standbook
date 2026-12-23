import {allTeams,areas,byID,blankTeam,normalize,sports,venues,kinds,type Venue,type Visit,type Sport} from './model'

export type Journal={name:string,visits:Visit[],checks:string[],custom:Venue[]}
export type Mode='local'|'locked'|'cloud'|'incomplete'
export type Snapshot={mode:Mode,journal:Journal,version:string|null}
const key='standbook.v1'
const empty=():Journal=>({name:'My profile',visits:[],checks:[],custom:[]})
function valid(ok:unknown,message='Choose a valid Standbook backup.'):asserts ok{
 if(!ok)throw Error(message)
}
const known=(items:unknown):items is string[]=>Array.isArray(items)&&items.every(k=>typeof k==='string'&&allTeams.has(k))
type PlaceInput=Pick<Venue,'city'|'name'|'state'|'category'|'lat'|'lon'>&{sports:Sport[],id?:string}
function personalVenue(raw:PlaceInput):Venue {
 const {lat,lon,category,state}=raw
 const name=raw.name?.trim(),city=raw.city?.trim(),region=areas.find(a=>a[0]===state)?.[1]
 valid(name&&name.length<=90&&city&&city.length<=80&&region&&(category==='neutral'||category==='historical'),'Check the venue name, type and city.')
 valid(typeof lat==='number'&&lat>=12&&lat<=75&&typeof lon==='number'&&lon>=-176&&lon<=-45,'Move the pin to the venue location.')
 valid(Array.isArray(raw.sports)&&raw.sports.length&&raw.sports.every(s=>sports.includes(s)),'Select a sport.')
 const id=raw.id??'my-'+crypto.randomUUID()
 valid(/^my-[a-f0-9-]{36}$/i.test(id))
 return {id,name,city,state,region,lat,lon,category,personal:true,teams:[...new Set(raw.sports)].map(blankTeam),opened:'',url:'',keywords:''}
}

function cleanVisit(v:Visit,places:Set<string>):Visit{
 valid(v && typeof v.id==='string' && /^[a-f0-9-]{36}$/i.test(v.id) && Object.hasOwn(kinds,v.kind))
 valid(places.has(v.venue),'A venue in this journal is missing. Include any personal venues in the backup.')
 valid(typeof v.note==='string'&&typeof v.date==='string'&&(!v.date||/^\d{4}-\d{2}-\d{2}$/.test(v.date))&&Number.isFinite(v.updated))
 valid(known(v.teams),'This journal references an unknown team.')
 valid(!v.context||typeof v.context==='string')
 const regular=v.kind==='game'?v.regular:null
 if(regular){
  const {from,to,holder}=regular
  valid([from,to].every(y=>typeof y==='string'&&(!y||/^\d{4}$/.test(y)&&Number(y)>=1800&&Number(y)<=new Date().getFullYear()))&&(!from||!to||from<=to)&&typeof holder==='boolean','Check the season dates.')
 }
 return {id:v.id,venue:v.venue,kind:v.kind,note:v.note.trim(),date:regular?'':v.date,teams:v.kind==='game'?[...new Set(v.teams)]:[],updated:v.updated,context:v.kind==='game'?v.context||'Game':null,regular:regular?{from:regular.from,to:regular.to,holder:regular.holder}:null}
}

// Accept both an exported file and the original hosted Standbook journal response.
// Only carry over defined data fields. Never trust URLs, images or credentials in a backup.
export function parseBackup(raw:unknown):Journal{
 const data=raw as Journal
 valid(data && typeof data.name==='string'&&Array.isArray(data.visits)&&Array.isArray(data.custom??[])&&known(data.checks??[]))
 const custom=(data.custom||[]).map(v=>{
  valid(v?.id&&Array.isArray(v.teams))
  return personalVenue({...v,sports:v.teams.map(t=>t.league)})
 })
 const ids=new Set([...byID.keys(),...custom.map(v=>v.id)])
 const visits=data.visits.map(v=>cleanVisit(v,ids)).sort((a,b)=>b.updated-a.updated)
 valid(ids.size===byID.size+custom.length&&new Set(visits.map(v=>v.id)).size===visits.length)
 return {name:data.name.slice(0,45).trim()||'My profile',checks:[...new Set(data.checks||[])],visits,custom}
}

export function merge(base:Journal,addition:Journal):Journal{
 // Existing edits take priority when the same item appears twice.
 const uniques=<T extends {id:string}>(a:T[],b:T[])=>[...new Map([...b,...a].map(x=>[x.id,x])).values()]
 return parseBackup({name:base.name==='My profile'?addition.name:base.name,custom:uniques(base.custom,addition.custom),
  visits:uniques(base.visits,addition.visits),checks:[...base.checks,...addition.checks]})
}
export type Action=
 | {action:'merge',journal:Journal}
 | {action:'profile',name:string}
 | {action:'check',team:string,on:boolean}
 | {action:'save'} & Omit<Visit,'updated'|'id'> & {id?:string}
 | {action:'delete'|'removeVenue',id:string}
 | {action:'venue'} & PlaceInput
export function changeJournal(base:Journal,act:Action):Journal{
 const j={...base}
 switch(act.action){
  case 'merge':return merge(j,act.journal)
  case 'profile':j.name=act.name.trim().slice(0,45);valid(j.name,'Enter a display name.');break
  case 'check':
   valid(allTeams.has(act.team))
   j.checks=act.on?[...new Set([...j.checks,act.team])]:j.checks.filter(x=>x!==act.team);break
  case 'removeVenue':
   valid(!j.visits.some(v=>v.venue===act.id),'Remove visits at this venue first.')
   j.custom=j.custom.filter(v=>v.id!==act.id);break
  case 'venue':{
   const v=personalVenue(act)
   valid(!act.id||j.custom.some(x=>x.id===v.id),'This venue has already been removed.')
   valid(![...venues,...j.custom].some(t=>t.id!==v.id&&t.state===v.state&&normalize(t.name)===normalize(v.name)&&normalize(t.city)===normalize(v.city)),'This venue is already on the map.')
   j.custom=[v,...j.custom.filter(t=>t.id!==v.id)];break
  }
  case 'save':{
   valid(!act.id||j.visits.some(v=>v.id===act.id),'This entry has already been removed.')
   const v=cleanVisit({...act,id:act.id||crypto.randomUUID(),updated:Date.now()},new Set([...byID.keys(),...j.custom.map(v=>v.id)]))
   j.visits=[v,...j.visits.filter(t=>t.id!==v.id)];break
  }
  case 'delete':j.visits=j.visits.filter(v=>v.id!==act.id);break
  default: throw Error('Unknown journal action.')
 }
 return j
}

export function localJournal(){
 const raw=localStorage.getItem(key)
 return raw?parseBackup(JSON.parse(raw)):empty()
}
async function api(body?:object){
 const response=await fetch('/api/journal',{cache:'no-store',method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined})
 if(!body&&(response.status===404||response.ok&&response.headers.get('content-type')?.includes('text/html')))return {mode:'local'}
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Couldn’t reach the journal. Check your connection.')
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'Couldn’t save your changes.')
 return data
}
export async function readJournal():Promise<Snapshot>{
 const data=await api()
 valid(['cloud','local','incomplete','locked'].includes(data.mode),'Unknown journal service.')
 return data.mode==='cloud'?{mode:'cloud',journal:data.journal===null?empty():parseBackup(data.journal),version:data.version}:
  {mode:data.mode,version:null,journal:localJournal()}
}
export async function connect(password?:string){
 await api(password===undefined?{action:'logout'}:{action:'login',password})
 return readJournal()
}
export async function writeJournal(before:Snapshot,act:Action):Promise<Snapshot>{
 if(before.mode==='cloud'){
  const journal=changeJournal(before.journal,act)
  const {version}=await api({action:'write',version:before.version,journal})
  return {mode:'cloud',journal,version}
 }
 const save=()=>{
  const journal=changeJournal(localJournal(),act)
  localStorage.setItem(key,JSON.stringify(journal))
  return {...before,journal}
 }
 return navigator.locks? navigator.locks.request(key,save):save()
}
export function download(j:Journal){
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:'standbook-v1',...j},null,2)],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url;a.download='standbook-backup-'+new Date().toISOString().slice(0,10)+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
