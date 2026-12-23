import {useState,useMemo,useEffect,useRef} from 'react'
import {Map as MapIcon,Ticket,ChartNoAxesColumn,Share2,ChevronDown,ChevronUp,SlidersHorizontal,Check,Plus,MapPin,Target,ArrowDownUp,Trophy,Building2,Download,SearchX,X,Globe2,Medal,Flag,Info} from 'lucide-react'
import {Cloud,LockKeyhole,HardDrive} from 'lucide-react'
import {type Action,type Snapshot,readJournal,writeJournal,connect} from './journal'
import {Backups} from './backups'
import VenueMap from './venue-map'
import Share from './share'
import {type Kind,type Sport,type Visit,type Venue,type Stats,leagues,venues,byID,normalize,keywords,kinds,colors,sportsAt,teamName,allTeams,tenants,getStats,place,pct} from './model'
import {Row,Details,Filters,type Filter,initial,LogForm,Entry,Modal,SearchBox,icons} from './ui'
import {TeamScreen} from './teams'
import AddPlace from './add-place'
import {category,categories,activeVenues,venueText,type Category} from './model'
const tabs=['Explore','My visits','Teams','Stats']
const symbols=[MapIcon,Ticket,Trophy,ChartNoAxesColumn]
const sortNames=['Featured','Name A–Z','By state','Largest first','Oldest first']
const sorters=[()=>0,(a:Venue,b:Venue)=>a.name.localeCompare(b.name),(a:Venue,b:Venue)=>a.region.localeCompare(b.region)||a.city.localeCompare(b.city),(a:Venue,b:Venue)=>b.teams[0].capacity-a.teams[0].capacity,(a:Venue,b:Venue)=>Number(a.opened)-Number(b.opened)]
const sources=['current_National_Football_League_stadiums','current_Major_League_Baseball_stadiums','National_Basketball_Association_arenas','National_Hockey_League_arenas','NCAA_Division_I_FBS_football_stadiums','NCAA_Division_I_FCS_football_stadiums','NCAA_Division_I_basketball_arenas']
function About({close}:{close:()=>void}){
 return <Modal title="About the map" close={close}><div className="body about">
 <h3>Reading the map</h3><p>A dot marks one venue. Split dots show multiple tenants, even when both colors match. At a shared college court, the men’s and women’s teams use one school marker. A numbered circle groups nearby venues. Select it to zoom in.</p>
 <p>Filter by one or more sports using the colored dots. Visited venues show a checkmark. A dark center on a numbered circle means you’ve visited at least one venue in that group.</p>
 <h3>How visits count</h3><p>All four visit types count toward active progress at current home venues. Each counts once overall and once per sport it hosts. Historical and special-event entries count only in your all-time totals. Converted sites can have separate records for each era.</p><p>Use Regular visits to cover several seasons in one entry. Select any teams you remember or mark them separately under Teams. A franchise counts once even if you saw it under multiple names.</p>
 <h3>Coverage and sources</h3><p>The 2026 directory covers the four pro leagues and Division I football and basketball, including some secondary home courts. Historical and special-event sites are a curated selection. Use Add venue to pin any you’re missing. Capacities vary by setup. Some campus pins are approximate.</p>
 <p>Venue data adapted from Wikipedia and individual venue pages. <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></p>
 <div className="sourceLinks">{sources.map((s,i)=><a key={s} href={'https://en.wikipedia.org/wiki/List_of_'+s} target="_blank" rel="noreferrer">{['NFL','MLB','NBA','NHL','FBS','FCS','Basketball'][i]}</a>)}</div>
 <p>Photos from Wikimedia Commons. Open each photo credit for its original file, creator and license. <a href="/cities-license.txt" target="_blank" rel="noreferrer">City data credits</a>. Base map from <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a> and the USDA Forest Service. Street data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.</p>
 </div></Modal>
}
function Journal({log,edit,open,go,places}:{places:Map<string,Venue>,log:Visit[],edit:(e:Visit)=>void,open:(v:Venue)=>void,go:()=>void}){
 const [q,search]=useState(''),[kind,select]=useState(''),[recent,sort]=useState(true)
 const venueCount=new Set(log.map(e=>e.venue)).size
 const entries=log.filter(e=>(!kind||e.kind===kind||kind==='regular'&&e.regular)&&normalize([e.note,e.date,e.regular?.from,e.regular?.to,e.regular?.holder?'season ticket holder':'',e.context,...e.teams,keywords.get(e.venue)||venueText(places.get(e.venue)!),categories[category(places.get(e.venue)!)],kinds[e.kind]].join(' ')).includes(normalize(q)))
 if(!recent)entries.sort((a,b)=>(b.date||b.regular?.from||'').localeCompare(a.date||a.regular?.from||''))
 return <main className="scroll"><div className="wrap">
 <div className="pagehead"><div><h1>My visits</h1><p>{log.length} {log.length===1?'entry':'entries'} at {venueCount} {venueCount===1?'venue':'distinct venues'}</p></div>
 <button className="primary" onClick={go}><Plus size={18}/>Log visit</button></div>
 {log.length?<><div className="journalfilters"><SearchBox q={q} set={search} placeholder="Search venues, dates, or notes…"/><select aria-label="Filter visits" value={kind} onChange={e=>select(e.target.value)}><option value="">All visit types</option><option value="regular">Regular visits</option>{Object.entries(kinds).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select><select aria-label="Sort visits" value={+recent} onChange={e=>sort(e.target.value==='1')}><option value="1">Recently logged</option><option value="0">Visit date</option></select></div>
 <section className="panel journal">{entries.map(e=><Entry key={e.id} entry={e} showVenue venue={places.get(e.venue)} edit={()=>edit(e)} open={()=>open(places.get(e.venue)!)}/>)}{!entries.length&&<div className="empty"><SearchX/><h3>No matching visits</h3><button onClick={()=>{select('');search('')}}>Clear filters</button></div>}</section></>:<div className="empty panel"><Ticket size={45}/><h2>Your first stop</h2><p>Pick a venue and log a game, a concert, another event or a look around.</p><button className="outline" onClick={go}>Explore venues</button></div>}
 </div></main>
}
function StatsScreen({stats,log,go,share,teams,browse}:{stats:Stats,log:Visit[],go:(s?:Sport)=>void,share:()=>void,teams:(s?:Sport)=>void,browse:(k:Category)=>void}){
 const [mode,set]=useState(false)
 const runs=log.filter(t=>t.regular).length,cities=new Set(stats.complete.map(v=>place(v))).size
 const figures=[{I:Building2,n:stats.complete.length,k:'All-time venues',note:stats.list.length+' of '+activeVenues.length+' active · '+stats.percent},{I:Ticket,n:log.length,k:'Log entries',note:runs+' regular '+(runs===1?'entry':'entries')},{I:Trophy,n:stats.groups.size,k:'Teams seen',note:stats.top.length?'Most in '+stats.top.join(', '):'All eras'},{I:Globe2,n:stats.regions,k:'States & provinces',note:cities+(cities===1?' city':' cities')}]
 return <main className="scroll"><div className="wrap">
 <div className="pagehead"><div><h1>My stats</h1><p>All-time progress across every sport</p></div><button className="primary" onClick={share}><Share2 size={17}/>Create graphic</button></div>
 <div className="metrics">{figures.map(({I,n,k,note})=><div className="panel" key={k}><span><I size={18}/>{k}</span><strong>{n}</strong><small>{note}</small></div>)}</div>
 <section className="panel eras">{(['active','historical','neutral'] as Category[]).map(k=><button key={k} onClick={()=>browse(k)}><span className={'pill '+k}>{categories[k]}</span><b>{stats.complete.filter(v=>category(v)===k).length}</b><span>{k==='active'?' / '+activeVenues.length+' · '+stats.percent:'visited'}</span></button>)}</section>
 <div className="statgrid"><section className="panel"><div className="stathead"><h2>By sport</h2><div className="seg"><button aria-pressed={!mode} onClick={()=>set(false)}>Venues</button><button aria-pressed={mode} onClick={()=>set(true)}>Teams</button></div></div>
 {stats.breakdown.map(b=>{
 const n=mode?b.teams:b.hits,total=mode?b.totalTeams:b.count
 return <button key={b.s} className="sportrow" onClick={()=>mode?teams(b.s):go(b.s)}><i style={{background:colors[b.s]}}/><b>{leagues[b.s]}</b><span>{n} / {total}</span><strong>{pct(n,total)}</strong><div><div style={{width:pct(n,total),background:colors[b.s]}}/></div></button>
 })}
 <p className="help">{mode?'Current teams include their former names. Defunct teams count in all-time totals. Men’s and women’s basketball count separately.':'Only active home venues count toward these percentages. Shared venues count once in each sport they host.'}</p>
 </section>
 <section className="panel"><h2>By visit type</h2>{(Object.keys(kinds) as Kind[]).map(k=>{const I=icons[k];return <div className="kindrow" key={k}><span className="ico"><I size={18}/></span>{kinds[k]}<b>{log.filter(e=>e.kind===k).length}</b></div>})}
 <h2 className="spaced">Teams seen</h2>
 {!stats.seen.size?<p className="help">Select a team during a visit or check it off separately.</p>:<div className="seen">{[...stats.seen].map(k=>{const t=allTeams.get(k);return t&&<span key={k}><i style={{background:colors[t.league]}}/>{teamName(t)}</span>})}</div>}
 <button className="link" onClick={()=>teams()}>Open team checklist</button></section></div>
 </div></main>
}
export default function Page(){
 const [tab,nav]=useState(0),[active,choose]=useState<Sport[]>([]),[q,search]=useState(''),[status,show]=useState('All'),[sort,order]=useState(0)
 const [filters,apply]=useState<Filter>(initial),[full,expand]=useState(false),[sheet,raise]=useState(false)
 const [visits,setVisits]=useState<Visit[]>([]),[focus,select]=useState<Venue|null>(null),[hover,setHover]=useState<string>()
 const [popup,setPopup]=useState(''),[entry,change]=useState<Visit>(),[adding,setAdding]=useState<Venue>()
 const [ready,confirmReady]=useState(false),[busy,wait]=useState(false),[error,setError]=useState(''),[fatal,issue]=useState(''),[flash,tell]=useState('')
 const [name,update]=useState('My profile'),[temp,editName]=useState('')
 const [limit,more]=useState(50)
 const scroller=useRef<HTMLDivElement>(null)
 const [checks,setChecks]=useState<string[]>([]),[custom,setCustom]=useState<Venue[]>([]),[scope,setScope]=useState(''),[teamSport,teamFilter]=useState(''),[pending,setPending]=useState<Set<string>>(new Set())
 const directory=useMemo(()=>[...venues,...custom],[custom])
 const places=useMemo(()=>new Map(directory.map(v=>[v.id,v])),[directory])
 const stats=useMemo(()=>getStats(visits,checks,custom),[visits,checks,custom])
 const [current,setCurrent]=useState<Snapshot>()
 const snapshot=useRef<Snapshot|undefined>(undefined)
 const pipeline=useRef(Promise.resolve())
 function display(next:Snapshot){
  snapshot.current=next;setCurrent(next)
  const {visits,checks,custom,name}=next.journal
  setVisits(visits);setChecks(checks);setCustom(custom);update(name)
  issue('');confirmReady(true)
 }
 function schedule<T,>(fn:()=>Promise<T>){
  const result=pipeline.current.then(fn)
  pipeline.current=result.then(()=>{},()=>{})
  return result
 }
 function commit(act:Action){
  const cloud=snapshot.current?.mode==='cloud'
  return schedule(async()=>{
   const before=snapshot.current
   if(!before||cloud!==(before.mode==='cloud'))throw Error('Your profile changed. Reopen the entry.')
   try{
    const after=await writeJournal(before,act)
    display(after)
    return after.journal
   }catch(err){
    if(cloud)try{display(await readJournal())}catch{}
    throw err
   }
  })
 }
 async function saveTeam(team:string,on:boolean){
  if(!ready||pending.has(team)){if(!ready)tell('Reload your visits before saving.');return}
  setPending(prev=>new Set([...prev,team]))
  try{await commit({action:'check',team,on})}
  catch(e){tell((e as Error).message||'Couldn’t save the team. Try again.')}
  finally{setPending(prev=>{const next=new Set(prev);next.delete(team);return next})}
 }
 function load(){
  return schedule(async()=>{
   try{display(await readJournal())}
   catch{issue('Your visit history couldn’t load.')}
  })
 }
 useEffect(()=>{
  load()
  const refresh=()=>{if(!document.hidden)load()}
  document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);window.addEventListener('storage',refresh)
  return ()=>{document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh);window.removeEventListener('storage',refresh)}
 },[])
 useEffect(()=>{if(!flash)return;const t=setTimeout(()=>tell(''),2650);return()=>clearTimeout(t)},[flash])
 useEffect(()=>{function key(e:KeyboardEvent){if(e.key==='Escape'&&!popup){if(focus)select(null);else if(full)expand(false);else raise(false)}}document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[full,focus,popup])
 function modal(s=''){setError('');setPopup(s)}
 function open(v:Venue){select(v);setHover(undefined);raise(false);nav(0)}
 function add(v:Venue,e?:Visit){setAdding(v);change(e);modal('log')}
 function clear(){setScope('');apply(initial);show('All');choose([]);search('');select(null);setHover(undefined)}
 function go(s?:Sport){clear();nav(0);if(s){setScope('active');choose([s])}}
 async function submit(body:object){
  if(busy)return
  if(!ready){setError('Reload your history before saving.');return}
  wait(true);setError('')
  try{
   const act=body as Action
   const after=await commit(act)
   if(act.action==='removeVenue'){select(null);tell('Venue removed')}
   else if(act.action==='venue'){clear();open(after.custom[0]);tell(popup==='editVenue'?'Venue updated':'Venue added to your map')}
   else if(act.action==='profile'){tell('Profile saved')}
   else if(act.action==='delete'){tell('Visit deleted')}
   else tell(entry?'Visit updated':'Visit logged at '+adding?.name)
   modal()
  }catch(e){setError((e as Error).message||'Couldn’t save. Check your connection and retry.')}finally{wait(false)}
 }
 const count=Object.values(filters).filter(Boolean).length+active.length
 const list=useMemo(()=>{
  const needle=normalize(q),words=needle.split(' ').filter(Boolean)
  const arr=directory.filter(v=>{
   if(scope&&category(v)!==scope)return false
   if(status==='Visited'&&!stats.visited.has(v.id)||status==='Unvisited'&&stats.visited.has(v.id))return false
   if(filters.region&&v.state!==filters.region||filters.shared&&tenants(v).length<2||filters.kind&&!visits.some(e=>e.venue===v.id&&e.kind===filters.kind))return false
   if(!v.teams.some(t=>(!active.length||active.includes(t.league))&&(!filters.division||t.conference.startsWith(filters.division)||t.gender===filters.division)&&(!filters.conference||t.conference.split(' · ').at(-1)===filters.conference)))return false
   return !words.length||words.every(w=>(keywords.get(v.id)||venueText(v)).includes(w))
  })
  if(sort)arr.sort(sorters[sort])
  else if(needle){
   const rank=(v:Venue)=>normalize(v.name).startsWith(needle)?0:normalize(v.city)===needle?1:v.teams.some(t=>normalize(t.name).startsWith(needle))?2:(keywords.get(v.id)||venueText(v)).includes(needle)?3:4
   arr.sort((a,b)=>rank(a)-rank(b))
  }
  return arr
 },[q,active,status,stats,filters,sort,visits,directory,scope])
 useEffect(()=>{if(scroller.current)scroller.current.scrollTop=0;more(50)},[q,active,status,sort,filters,scope])
 const initials=name==='My profile'?'SB':name.split(/\s+/).map(t=>t[0]).filter(Boolean).slice(0,2).join('').toUpperCase()
 const visitEdit=(e:Visit)=>add(places.get(e.venue)!,e)
 return <div className={'app'+(full?' full':'')}>
 <header><button className="brand" onClick={()=>go()} aria-label="Standbook home"><img src="/favicon.svg" alt=""/>Standbook</button>
 <nav>{tabs.map((label,i)=>{const I=symbols[i];return <button key={label} aria-current={tab===i?'page':undefined} onClick={()=>{nav(i);teamFilter('');select(null);setHover(undefined);raise(false)}}><I size={19}/>{label}</button>})}</nav>
 <div className="actions">{current&&<button className="syncQuick" aria-label="Backups and sync" title={current.mode==='cloud'?'Cloud sync enabled':current.mode==='locked'?'Unlock cloud sync':'Saved in this browser'} onClick={()=>modal('backups')}>{current.mode==='cloud'?<Cloud size={18}/>:current.mode==='locked'?<LockKeyhole size={17}/>:<HardDrive size={17}/>}<span>{current.mode==='cloud'?'Synced':current.mode==='locked'?'Unlock':'Local'}</span></button>}<button className="primary share" aria-label="Share stats"  onClick={()=>modal('share')}><Share2 size={17}/>Share stats</button><button aria-label="My profile" className="avatar" onClick={()=>{editName(name);modal('profile')}}><span>{initials}</span><ChevronDown size={16}/></button></div></header>
 {fatal&&<div className="fatal" role="alert">{fatal} <button onClick={load}>Retry</button></div>}
 {tab===0?<main className={'explore'+(sheet?' raised':'')+(focus?' focused':'')}>
 <aside className="sidebar">
 <button className="handle" aria-label={sheet?'Show map':'Show venue list'} onClick={()=>raise(!sheet)}><span/></button>
 <div className="sidebarTop">
 <div className="titleline"><h1>Venues <small>{list.length}</small></h1><button className="addVenue" onClick={()=>modal('venue')}><Plus size={15}/>Add venue</button><button className={'filter'+(count?' applied':'')} onClick={()=>modal('filter')}><SlidersHorizontal size={16}/>Filters{count?' ('+count+')':''}</button><button className="mobile icon" aria-label="Toggle venue list" onClick={()=>raise(!sheet)}>{sheet?<ChevronDown size={20}/>:<ChevronUp size={20}/>}</button></div>
 <SearchBox q={q} set={s=>{search(s);select(null);if(s)raise(true)}}/>
 <div className="seg">{['All','Visited','Unvisited'].map(k=><button key={k} aria-pressed={status===k} onClick={()=>{show(k);select(null);if(k!=='Visited')apply({...filters,kind:''})}}>{k}</button>)}</div>
 </div>
 <div className="sortline"><label className="scope">{scope?categories[scope as Category]:'All venues'}<ChevronDown size={14}/><select aria-label="Venue category" value={scope} onChange={e=>{setScope(e.target.value);select(null)}}><option value="">All venues</option><option value="active">Active venues</option><option value="historical">Historical venues</option><option value="neutral">Special events</option></select></label>
 {(q||count>0||scope||status!=='All')&&<button className="reset" onClick={clear}>Reset</button>}
 <label><ArrowDownUp size={14}/>{q&&!sort?'Best match':sortNames[sort]}<ChevronDown size={14}/><select aria-label="Sort venues" value={sort} onChange={e=>order(+e.target.value)}>{sortNames.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label></div>
 <div className="rows" ref={scroller} onScroll={e=>{const el=e.currentTarget;if(el.scrollHeight-el.scrollTop-el.clientHeight<600&&limit<list.length)more(n=>n+50)}}>
 {list.slice(0,limit).map(v=><Row key={v.id} v={v} open={()=>open(v)} selected={v===focus} hover={setHover} add={()=>add(v)} done={stats.visited.has(v.id)}/>)}
 {!list.length&&<div className="empty"><SearchX size={32}/><h3>{status==='Visited'&&!stats.complete.length?'No visits yet':'No matching venues'}</h3><p>{status==='Visited'&&!stats.complete.length?'Use the + beside a venue to log your first visit.':'Try a different name, city or filter.'}</p><button className="outline" onClick={clear}>Show all venues</button><button className="link" onClick={()=>modal('venue')}>Add a missing venue</button></div>}
 </div></aside>
 <div className="mapwrap"><VenueMap list={list} stats={stats} focus={focus} onVenue={open} hover={hover} active={active} toggle={s=>{select(null);choose(s?active.includes(s)?active.filter(a=>a!==s):[...active,s]:[])}} full={full} onFull={()=>{expand(!full);raise(false)}} onInfo={()=>modal('info')} onStats={()=>{expand(false);nav(3);select(null)}}/>
 {focus&&<Details manage={()=>modal('editVenue')} key={focus.id} swap={v=>{clear();open(v)}} v={focus} log={visits.filter(e=>e.venue===focus.id)} close={()=>select(null)} add={()=>add(focus)} edit={visitEdit}/>}</div>
 </main>:tab===1?<Journal places={places} log={visits} edit={visitEdit} open={v=>{clear();open(v)}} go={()=>go()}/>:tab===2?<TeamScreen stats={stats} log={visits} checks={checks} save={saveTeam} pending={pending} go={()=>nav(1)} initialSport={teamSport} custom={custom}/>:<StatsScreen teams={s=>{teamFilter(s||'');nav(2)}} browse={k=>{go();setScope(k);show('Visited');raise(true)}} stats={stats} log={visits} go={go} share={()=>modal('share')}/>}
 {(popup==='venue'||popup==='editVenue')&&<AddPlace q={q} original={popup==='editVenue'?focus||undefined:undefined} used={popup==='editVenue'&&stats.visited.has(focus!.id)} close={()=>!busy&&modal()} busy={busy} submit={submit} error={error}/>}
 {popup==='log'&&adding&&<LogForm v={adding} entry={entry} close={()=>modal()} submit={submit} busy={busy} error={error}/>}
 {popup==='filter'&&<Filters filter={filters} active={active} close={()=>modal()} apply={(f,s)=>{select(null);apply(f);choose(s);if(f.kind)show('Visited');else if(filters.kind)show('All');modal()}}/>}
 {popup==='info'&&<About close={()=>modal()}/>}
 {popup==='share'&&<Share stats={stats} name={name==='My profile'?'':name} close={()=>modal()}/>}
 {popup==='backups'&&current&&<Backups current={current} close={()=>modal()} auth={async pass=>{
  await schedule(async()=>{display(await connect(pass))});clear();nav(0);modal();tell(pass===undefined?'Signed out · Local journal':'Cloud journal unlocked')
 }} save={async journal=>{await commit({action:'merge',journal});clear();nav(1);modal();tell('Backup merged')}}/>}
 {popup==='profile'&&<Modal title="My profile" close={()=>modal()}><form onSubmit={e=>{e.preventDefault();submit({action:'profile',name:temp})}}><div className="body"><div className="profile"><span>{initials}</span><div><b>{name}</b><small>{current?.mode==='cloud'?'Private cloud journal':'Saved in this browser'}</small></div></div>
 <label className="field">Display name<input required value={temp} maxLength={45} onChange={e=>editName(e.target.value)}/></label><p className="help">Your name appears on share graphics. Visits and notes stay in your private profile.</p>{error&&<p role="alert">{error}</p>}
 <div><button type="button" className="link" disabled={!current} onClick={()=>modal('backups')}><Cloud size={17}/>Backups &amp; sync</button></div>
 <button className="link" type="button" onClick={()=>modal('info')}><Info size={17}/> Map info and credits</button></div>
 <div className="foot"><button type="button" className="outline" onClick={()=>modal()}>Cancel</button><button className="primary" disabled={busy||!temp.trim()}>Save profile</button></div></form></Modal>}
 {flash&&<div className="toast" role="status">{!flash.match(/Couldn|Reload/)&&<Check size={18}/>}{flash}</div>}
 </div>
}
