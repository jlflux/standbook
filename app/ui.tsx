import {useEffect,useRef,useState} from 'react'
import {ArrowUpDown,Building2,CalendarDays,Check,ChevronDown,ChevronRight,CircleCheck,Compass,Ellipsis,ExternalLink,Eye,Flag,Info,MapPin,Music2,Pencil,Plus,Search,SlidersHorizontal,Ticket,Trash2,Trophy,X} from 'lucide-react'
import {type Venue,type Visit,type Sport,type Kind,type Stats,teamKey,teamName,category,categories,contexts,areas,allTeams,byID,place,kinds,sports,sportsAt,leagues,colors,unique,tenants,venues} from './model'
import {TeamsPicker} from './teams'
export const icons={game:Trophy,concert:Music2,event:Ticket,stop:Eye}
export function Photo({v,large=false}:{v:Venue,large?:boolean}){
 const s=v.teams[0].league
 return <span className={'photo'+(large?' large':'')} style={{backgroundColor:colors[s]+'21',color:colors[s]}}>
  {v.photo?<img src={'/stadiums/'+v.photo} loading={large?'eager':'lazy'} alt={large?v.name:''}/>:<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><g opacity="0.32"><path d="M0 47h120M9 25h16M84 16h20M11 67h100"/><circle cx="69" cy="28" r="12" fill="currentColor" stroke="none"/></g><path d="M20 39V19l12 4-12 4m80 12V19l-12 4 12 4M60 32V13l12 4-12 4"/><path fill="white" d="m13 40 8 21q39 12 78 0l8-21Z"/><path d="m28 46 5 18m9-16 3 18m15-17v18m18-19-3 18m17-20-5 18"/><ellipse cx="60" cy="40" rx="47" ry="10" fill="white"/><ellipse cx="60" cy="41" rx="34" ry="4" fill="currentColor"/></svg>}
 </span>
}
export function Pills({v}:{v:Venue}){return <span className="pills">{v.category&&<span className={"pill "+v.category}>{categories[v.category]}</span>}{sportsAt(v).map(s=><span className={'pill '+s} style={{backgroundColor:colors[s]+'19'}} key={s}><i style={{background:colors[s]}}/>{s}</span>)}</span>}
export function SearchBox({q,set,placeholder='Search venues, teams, or cities…'}:{q:string,set:(v:string)=>void,placeholder?:string}){
 return <div className="search"><Search size={19}/><input aria-label={placeholder} placeholder={placeholder} type="text" value={q} onChange={e=>set(e.target.value)}/>{q&&<button onClick={()=>set('')} aria-label="Clear search"><X size={18}/></button>}</div>
}
export function Modal({title,close,children,wide=false}:{title:string,close:()=>void,children:React.ReactNode,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
 return <dialog aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();close()}} onMouseDown={e=>{if(e.target===ref.current)close()}} className={wide?'wide':''}><div><div className="modalhead"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X size={21}/></button></div>{children}</div></dialog>
}
export function Row({v,done,open,add,hover,selected}:{v:Venue,done:boolean,open:()=>void,add:()=>void,hover:(s?:string)=>void,selected:boolean}){
 return <div className={'row'+(selected?' selected':'')} onMouseEnter={()=>hover(v.id)} onMouseLeave={()=>hover()}>
  <button className="rowbody" onClick={open}><Photo v={v}/><span className="venueText"><b>{v.name}</b><span>{place(v)}</span><Pills v={v}/></span></button>
  <button className={'quick'+(done?' done':'')} onClick={done?open:add} title={done?'View visits':'Log visit'} aria-label={(done?'View visits for ':'Log visit at ')+v.name}>{done?<Check size={17}/>:<Plus size={17}/>}</button>
 </div>
}
export function Entry({entry,edit,showVenue=false,open,venue}:{venue?:Venue,entry:Visit,edit:()=>void,showVenue?:boolean,open?:()=>void}){
 const Icon=icons[entry.kind],v=venue||byID.get(entry.venue)!
 const r=entry.regular
 const label=r?(r.holder?'Season ticket holder':'Regular visits'):entry.kind==='game'?entry.context||'Game':kinds[entry.kind]
 const when=r?(r.from?(r.to?r.from+'–'+r.to:'Since '+r.from):r.to?'Through '+r.to:'Ongoing'):entry.date?new Date(entry.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''
 return <div className="entry">
  {showVenue?<button className="picbutton" aria-label={v.name} onClick={open}><Photo v={v}/></button>:<span className="ico"><Icon size={19}/></span>}
  <div>{showVenue&&<button className="journalTitle" onClick={open}>{v.name}{v.category&&<span className={"pill "+v.category}>{categories[v.category]}</span>}</button>}<div className="entryInfo"><b>{label}</b><small>{when}</small></div>
   {entry.teams.length>0&&<span>{entry.teams.map(k=>allTeams.get(k)).filter(Boolean).map(t=>teamName(t!)).join(', ')}</span>}
   {entry.note&&<p>{entry.note}</p>}</div>
  <button title="Edit visit" className="icon" onClick={edit} aria-label="Edit visit"><Pencil size={16}/></button></div>
}
export function Details({v,log,close,add,edit,swap,manage}:{manage:()=>void,swap:(v:Venue)=>void,v:Venue,log:Visit[],close:()=>void,add:()=>void,edit:(e:Visit)=>void}){
 return <aside className="details floating" aria-label="Venue details">
 <div className="picwrap"><Photo large v={v}/><button className="icon floating" aria-label="Close venue" onClick={close}><X size={19}/></button>{v.credit&&<a className="attr" href={v.credit[3]} target="_blank" rel="noreferrer">© {v.credit[0]} · {v.credit[1]}</a>}</div>
 <div className="body">
  <Pills v={v}/><h2>{v.name}</h2><span className="location"><MapPin size={16}/>{place(v)}</span>
  <div className="facts"><div><small>{v.opened?'Opened':'Type'}</small><b>{v.opened||categories[category(v)]}</b></div>{v.teams[0].capacity>0&&<div><small>Capacity</small><b>{Math.max(...v.teams.map(t=>t.capacity)).toLocaleString('en-US')}</b></div>}<div><small>Log entries</small><b>{log.length}</b></div></div>
   {v.category&&<p className="extraHelp">{v.category==='historical'?'A former home or venue era.':'A neutral, preseason or special-event site.'} Visits stay separate from active progress.</p>}
  {v.personal&&<button className="also" onClick={manage}>Edit venue or map pin<Pencil size={16}/></button>}
  {v.related&&<button className="also" onClick={()=>swap(byID.get(v.related!)!)}>Related venue · {byID.get(v.related)?.name}<ChevronRight size={16}/></button>}
  {v.teams.some(t=>t.name)&&<h3>{v.category==='neutral'?'Featured teams':v.category?'Former teams':'Home teams'}</h3>}
  {tenants(v).filter(t=>t.name).map(t=>{
   const all=v.teams.filter(item=>item.name===t.name&&item.league===t.league)
   const done=all.filter(t=>log.some(e=>e.teams.includes(teamKey(t))))
   return <div className="tenant" key={teamKey(t)}><i style={{background:colors[t.league]}}/><div><b>{t.name}</b><small>{[t.league,t.conference,all.map(t=>t.gender).filter(Boolean).join(' & ')].filter(Boolean).join(' · ')}</small></div>{done.length>0&&<CircleCheck size={19} color="#0c9b70"/>}</div>
  })}
  {log.length>0&&<><h3 className="spaced">Visit history</h3>{log.map(e=><Entry key={e.id} entry={e} venue={v} edit={()=>edit(e)}/>)}</>}
  <div className="resources"><a target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+v.lat+','+v.lon}>Google Maps <ExternalLink size={14}/></a>
   {v.url&&<a target="_blank" rel="noreferrer" href={'https://en.wikipedia.org/wiki/'+v.url}>Venue info <ExternalLink size={14}/></a>}</div>
 </div>
 <div className="bottom"><button className="primary" onClick={add}><Plus size={19}/>{log.length?'Log another visit':'Log visit'}</button></div>
 </aside>
}
export function LogForm({v,entry,close,submit,busy,error}:{v:Venue,entry?:Visit,close:()=>void,submit:(d:object)=>void,busy:boolean,error:string}){
 const [kind,setKind]=useState<Kind>(entry?.kind||'game'),[date,setDate]=useState(entry?.date||''),[note,setNote]=useState(entry?.note||'')
 const [repeat,recur]=useState(!!entry?.regular),[holder,season]=useState(entry?.regular?.holder||false)
 const [from,start]=useState(entry?.regular?.from||''),[to,end]=useState(entry?.regular?.to||'')
 const [context,situation]=useState(entry?.context||(category(v)==='neutral'?'Neutral site':'Game'))
 const [teams,setTeams]=useState<string[]>(entry?entry.teams:category(v)==='active'&&v.teams.length===1?[teamKey(v.teams[0])]:[])
 const [remove,setRemove]=useState(false)
 const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset())
 const isRegular=kind==='game'&&repeat
 return <Modal title={remove?'Delete this entry?':entry?'Edit visit':'Log visit'} close={()=>!busy&&close()}>
 <form onSubmit={e=>{e.preventDefault();submit(remove?{action:'delete',id:entry!.id}:{action:'save',id:entry?.id,venue:v.id,kind,date:isRegular?'':date,note,teams:kind==='game'?teams:[],context:kind==='game'?(isRegular?'Game':context):null,regular:isRegular?{from,to,holder}:null})}}>
 <div className="body">
 <div className="mini"><Photo v={v}/><div><b>{v.name}</b><span>{place(v)}{v.category?' · '+categories[v.category]:''}</span></div></div>
 {remove?<p>This entry will be removed from your history. Separately checked teams and other visits will stay.</p>:<>
 <h3>What did you do?</h3><div className="kindgrid">{(Object.keys(kinds) as Kind[]).map(k=>{
  const I=icons[k];return <button key={k} type="button" aria-pressed={kind===k} onClick={()=>setKind(k)}><I size={18}/>{kinds[k]}</button>
 })}</div>
 {kind==='game'&&<>
  <div className="seg freq"><button type="button" aria-pressed={!repeat} onClick={()=>recur(false)}>One game</button><button type="button" aria-pressed={repeat} onClick={()=>recur(true)}>Regular visits</button></div>
  {repeat?<div className="seasons">
   <label className="teamChoice"><input type="checkbox" checked={holder} onChange={e=>season(e.target.checked)}/>Season ticket holder</label>
   <div className="seasonYears"><label className="field">First season<input type="number" inputMode="numeric" min="1800" max={d.getFullYear()} placeholder="Optional" value={from} onChange={e=>start(e.target.value)}/></label>
    <label className="field">Last season<input type="number" inputMode="numeric" min={from||1800} max={d.getFullYear()} placeholder="Ongoing" value={to} onChange={e=>end(e.target.value)}/></label></div>
   <p className="help">One entry covers the whole stretch. Log individual games separately whenever you like.</p>
  </div>:<label className="field context">Game type<select value={context} onChange={e=>{situation(e.target.value);if(!entry&&teams.length===1&&v.teams.length===1&&teamKey(v.teams[0])===teams[0]&&e.target.value==='Neutral site')setTeams([])}}>{contexts.map(s=><option key={s} value={s}>{s==='Game'?'Unspecified':s}</option>)}</select></label>}
  <TeamsPicker v={v} selected={teams} change={setTeams} regular={repeat}/>
 </>}
 {kind==='stop'&&<p className="help">Count the venue without adding an event or team.</p>}
 {!isRegular&&<label className="field">Visit date <small>Optional</small><input type="date" value={date} max={d.toISOString().slice(0,10)} onChange={e=>setDate(e.target.value)}/></label>}
 <label className="field">{kind==='concert'?'Artist or tour':kind==='event'?'Event name or notes':'Notes'} <small>Optional</small><textarea maxLength={500} rows={2} placeholder={kind==='concert'?'Who was on stage?':kind==='event'?'What event did you attend?':repeat?'Section, seats, favorite seasons…':kind==='game'?'Final score, favorite moment…':'Tour, gift shop, photo stop…'} value={note} onChange={e=>setNote(e.target.value)}/></label>
 {v.category&&<p className="help">Saved in your history. Active venue progress stays the same.</p>}
 </>}
 {error&&<p role="alert">{error}</p>}
 </div>
 <div className="foot">{entry&&!remove&&<button type="button" aria-label="Delete visit" className="icon red" onClick={()=>setRemove(true)}><Trash2 size={18}/></button>}
 <button type="button" className="outline" onClick={()=>remove?setRemove(false):close()}>Cancel</button>
 <button className={'primary'+(remove?' danger':'')} disabled={busy} type="submit">{busy?'Saving…':remove?'Delete visit':entry?'Save changes':isRegular?'Save regular visits':'Save visit'}</button></div>
 </form></Modal>
}
export type Filter={region:string,division:string,kind:string,shared:boolean,conference:string}
export const initial:Filter={region:'',division:'',kind:'',shared:false,conference:''}
export function Filters({filter,close,apply,active}:{filter:Filter,close:()=>void,apply:(f:Filter,s:Sport[])=>void,active:Sport[]}){
 const [f,set]=useState(filter),[sel,choose]=useState(active)
 const states=areas
 const conf=unique(venues.flatMap(v=>v.teams.map(t=>t.conference.split(' · ').at(-1)!))).filter(Boolean).sort()
 return <Modal title="Filters" close={close}><div className="body">
 <h3>Sports</h3><div className="opts">{sports.map(s=><button key={s} aria-pressed={sel.includes(s)} onClick={()=>choose(sel.includes(s)?sel.filter(k=>k!==s):[...sel,s])}><i style={{background:colors[s]}}/>{leagues[s]}</button>)}</div>
 <label className="field">State or province<select value={f.region} onChange={e=>set({...f,region:e.target.value})}><option value="">All locations</option>{states.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>
 <label className="field">College division<select value={f.division} onChange={e=>set({...f,division:e.target.value})}><option value="">All teams</option><option value="FBS">FBS football</option><option value="FCS">FCS football</option><option value="Men">Men’s basketball</option><option value="Women">Women’s basketball</option></select></label>
 <label className="field">College conference<select value={f.conference} onChange={e=>set({...f,conference:e.target.value})}><option value="">All conferences</option>{conf.map(n=><option key={n}>{n}</option>)}</select></label>
 <label className="field">Visit type<select value={f.kind} onChange={e=>set({...f,kind:e.target.value})}><option value="">All visit types</option>{Object.entries(kinds).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>
 <label className="teamChoice spaced"><input type="checkbox" checked={f.shared} onChange={e=>set({...f,shared:e.target.checked})}/>Shared venues only</label></div>
 <div className="foot"><button className="outline" onClick={()=>{set(initial);choose([])}}>Reset</button><button className="primary" onClick={()=>apply(f,sel)}>Apply filters</button></div></Modal>
}
