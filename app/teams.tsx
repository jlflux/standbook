import {useState} from 'react'
import {Check,Plus,X,Trophy,History,Ticket,ChevronDown,ChevronUp} from 'lucide-react'
import {type Team,type Sport,type Venue,type Visit,type Stats,category,teamKey,teamName,teamIndex,allTeams,byID,unique,colors,normalize,matches,oldTenants,franchise,leagues,sports} from './model'
import {SearchBox} from './ui'

const roster=[...allTeams.entries()].sort(([,a],[,b])=>a.name.localeCompare(b.name)||a.gender.localeCompare(b.gender))
const caption=(t:Team)=>[t.league,t.gender?t.gender+'’s':'',t.former?(t.current?'Now '+t.current:'Historical'):t.conference].filter(Boolean).join(' · ')
function searchTeams(q:string,league:string){
 const needle=normalize(q),words=needle.split(' ')
 const items=roster.filter(([k,t])=>(!league||league===t.league)&&matches(teamIndex.get(k)!,words))
 if(needle)items.sort(([,a],[,b])=>Number(normalize(b.name).startsWith(needle))-Number(normalize(a.name).startsWith(needle)))
 return items
}
function League({value,choose}:{value:string,choose:(s:string)=>void}){
 return <select value={value} aria-label="Team sport" onChange={e=>choose(e.target.value)}><option value="">All sports</option>{sports.map(k=><option key={k} value={k}>{leagues[k]}</option>)}</select>
}
export function TeamsPicker({v,selected,change,regular}:{v:Venue,selected:string[],change:(keys:string[])=>void,regular:boolean}){
 const [q,search]=useState(''),[sport,filter]=useState(''),[expand,open]=useState(false)
 const recommended=unique([...v.teams.filter(t=>t.name).map(teamKey),...oldTenants[v.name]||[]])
 const toggle=(key:string)=>change(selected.includes(key)?selected.filter(k=>k!==key):[...selected,key])
 const choice=(key:string)=>{
  const t=allTeams.get(key)!,on=selected.includes(key)
  return <button key={key} type="button" className="teamPick" onClick={()=>toggle(key)} aria-pressed={on}><i style={{background:colors[t.league]}}/><span>{t.name}<small>{caption(t)}</small></span>{on?<Check size={16}/>:<Plus size={16}/>}</button>
 }
 return <div className="pick">
  <div className="picktitle"><h3>Teams you saw {selected.length>0&&<em>{selected.length}</em>}</h3><small>Optional</small></div>
  <p className="help">{regular?'Add any teams you remember from those seasons.':'One team is enough. You can add others later.'}</p>
  {recommended.length>0&&<div className="teamPicks">{recommended.map(choice)}</div>}
  {selected.some(k=>!recommended.includes(k))&&<div className="tokens">{selected.filter(k=>!recommended.includes(k)).map(k=><button type="button" key={k} onClick={()=>toggle(k)} title="Remove team"><i style={{background:colors[allTeams.get(k)!.league]}}/>{teamName(allTeams.get(k)!)} <X size={14}/></button>)}</div>}
  <button type="button" className="link pickmore" aria-expanded={expand} onClick={()=>open(!expand)}>{expand?<ChevronUp size={17}/>:<Plus size={17}/>}{expand?'Close team search':'Find any team or opponent'}</button>
  {expand&&<div className="finder"><div className="picksearch"><input type="search" aria-label="Find a team" placeholder="Name or school…" value={q} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} autoFocus/><League value={sport} choose={filter}/></div>
   <div className="found" key={q+sport}>{searchTeams(q,sport).map(([key])=>choice(key))}<span className="noresults">No teams found</span></div></div>}
 </div>
}
export function TeamScreen({stats,log,checks,save,pending,go,initialSport,custom}:{stats:Stats,log:Visit[],checks:string[],save:(k:string,on:boolean)=>void,pending:Set<string>,go:()=>void,initialSport:string,custom:Venue[]}){
 const [q,search]=useState(''),[sport,filter]=useState(initialSport),[status,setStatus]=useState('All'),[era,setEra]=useState(''),[limit,more]=useState(72)
 const list=searchTeams(q,sport).filter(([k,t])=>(!era||Boolean(t.former)===(era==='old'))&&(status==='All'||stats.seen.has(k)===(status==='Seen')))
 const seen=list.filter(([k])=>stats.seen.has(k)).length
 const totalNames=stats.seen.size
 const allPlaces=new Map([...byID,...custom.map(v=>[v.id,v] as const)])
 const linked=new Map<string,string[]>()
 for(const e of log)for(const key of e.teams)linked.set(key,unique([...(linked.get(key)||[]),allPlaces.get(e.venue)?.name||'Visit']))
 const names=new Map<string,string[]>()
 for(const k of stats.seen){const grp=franchise.get(k)!;names.set(grp,[...(names.get(grp)||[]),k])}
 return <main className="scroll"><div className="wrap checklist">
  <div className="pagehead"><div><h1>Teams seen</h1><p>Check off a team without logging a game. Teams from your visits appear here automatically.</p></div><button className="outline" onClick={go}><Ticket size={17}/>My visits</button></div>
  <section className="checkSummary panel"><span className="trophyIcon"><Trophy size={24}/></span><div><strong>{stats.groups.size}</strong> unique teams <small>across {totalNames} {totalNames===1?'name':'names'}</small></div><p>Choose the name you remember. Former names stay visible and count once per franchise.</p></section>
  <div className="teamTools"><SearchBox q={q} set={s=>{search(s);more(72)}} placeholder="Search teams and schools…"/><League value={sport} choose={s=>{filter(s);more(72)}}/><select aria-label="Team era" value={era} onChange={e=>{setEra(e.target.value);more(72)}}><option value="">All eras</option><option value="now">Current names</option><option value="old">Historical names</option></select>
   <div className="seg">{['All','Seen','Unseen'].map(s=><button key={s} aria-pressed={s===status} onClick={()=>{setStatus(s);more(72)}}>{s}</button>)}</div></div>
  <div className="listing"><span>{list.length.toLocaleString()} {list.length===1?'result':'results'} · {seen} checked</span><button onClick={()=>{search('');setStatus('All');filter('');setEra('');more(72)}}>Reset filters</button></div>
  <div className="teamGrid">{list.slice(0,limit).map(([key,t])=>{
   const checked=stats.seen.has(key), manual=checks.includes(key),places=linked.get(key)||[],other=names.get(franchise.get(key)!)?.find(a=>a!==key)
   const auto=places.length>0
   return <div key={key} className={'teamCard'+(checked?' hit':'')}>
    <button type="button" role="checkbox" aria-label={teamName(t)+' '+t.league} aria-checked={checked} disabled={pending.has(key)||auto} onClick={()=>save(key,!manual)}><span className="tick">{checked&&<Check size={16}/>}</span>
    <span><strong>{t.name}</strong><small><i style={{background:colors[t.league]}}/>{caption(t)}</small>{!checked&&other&&<small>Seen as {allTeams.get(other)?.name}</small>}</span></button>
    {auto&&<div className="linked"><small title={places.join(', ')}>From {places[0]}{places.length>1?' +'+(places.length-1):''}</small><button disabled={pending.has(key)} aria-pressed={manual} onClick={()=>save(key,!manual)} title="Keep it checked even if the visit is deleted">{manual?'Kept separately':'Keep separately'}</button></div>}
   </div>
  })}</div>
  {limit<list.length&&<button className="outline loadMore" onClick={()=>more(n=>n+120)}>Show more teams</button>}
  {!list.length&&<div className="empty panel"><h3>No matching teams</h3><p>Try another name or change the filters.</p></div>}
  {log.length>0&&<p className="help">To remove a team that came from a visit, edit that entry under My visits. “Keep separately” saves an independent checkmark.</p>}
 </div></main>
}
