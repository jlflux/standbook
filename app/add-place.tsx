import {useState,useEffect,useMemo} from 'react'
import {MapPin,Trash2} from 'lucide-react'
import {areas,type Venue,sportsAt,type Sport,sports,leagues,colors,getStats,normalize,venues} from './model'
import {Modal} from './ui'
import VenueMap from './venue-map'
type Cities=Record<string,Record<string,[number,number]>>
const skip=()=>{}
const blank=getStats([])
export default function AddPlace({q,close,busy,submit,error,original,used}:{original?:Venue,used?:boolean,q:string,close:()=>void,busy:boolean,submit:(input:object)=>void,error:string}){
 const [name,rename]=useState(original?.name||q.slice(0,90)),[city,locate]=useState(original?.city||''),[state,region]=useState(original?.state||''),[selected,choose]=useState<Sport[]>(original?sportsAt(original):[])
 const [category,setCategory]=useState<string>(original?.category||'neutral'),[data,load]=useState<Cities>({}),[remove,ask]=useState(false)
 const [position,move]=useState<number[]|null>(null),[custom,pick]=useState(!!original)
 useEffect(()=>{fetch('/cities.json').then(r=>r.json()).then(d=>load(d as Cities)).catch(()=>pick(true))},[])
 const cities=useMemo(()=>Object.entries(data[state]||{}),[data,state])
 const coords=useMemo(()=>cities.find(([c])=>normalize(c)===normalize(city))?.[1],[cities,city])
 const same=!!original&&city===original.city&&state===original.state
 const initial=useMemo(()=>{if(same)return [original!.lat,original!.lon];const near=venues.find(v=>v.state===state);return coords||(near?[near.lat,near.lon]:[39,-96])},[coords,state,same,original])
 const allowed=!!(name.trim()&&city.trim()&&state&&selected.length&&position&&(coords||custom))
 if(remove)return <Modal title="Remove this venue?" close={close}><div className="body"><p>Remove {name} from your personal map?</p>{error&&<p role="alert">{error}</p>}</div><div className="foot"><button className="outline" onClick={()=>ask(false)}>Cancel</button><button className="primary danger" disabled={busy} onClick={()=>submit({action:'removeVenue',id:original!.id})}>Remove venue</button></div></Modal>
 return <Modal title={original?'Edit venue':'Add a venue'} close={close}><div className="body newplace">
 <p className="help">{original?'Changes apply to all visits at this venue.':'Add a missing venue to your private map.'} Active progress stays the same.</p>
 <label className="field">Venue name<input value={name} onChange={e=>rename(e.target.value)} maxLength={90} placeholder="Stadium or arena"/></label>
 <div className="seasonYears">
 <label className="field">State or province<select value={state} onChange={e=>{region(e.target.value);move(null);pick(false)}}><option value="">Select…</option>{areas.map(([k,a])=><option key={k} value={k}>{a}</option>)}</select></label>
 <label className="field">City<input maxLength={80} list="place-options" placeholder="City" value={city} onChange={e=>{locate(e.target.value);move(null);pick(false)}}/></label>
 <datalist id="place-options">{cities.filter(([c])=>normalize(c).startsWith(normalize(city))).slice(0,50).map(([c])=><option key={c} value={c}/>)}</datalist></div>
 {city.trim()&&state&&(coords||custom?<><p className="help">Drag the map to put the pin on the venue.</p><div className="miniMap">
 <VenueMap list={[]} stats={blank} focus={null} onVenue={skip} active={[]} toggle={skip} full={false} onFull={skip} onStats={skip} onInfo={skip} picker={move} initial={initial} zoomStart={same?4500:coords?1700:18}/>
 <MapPin fill="#f45528" size={31} className="centerPin"/></div></>:<button className="link" onClick={()=>pick(true)}>Place the pin manually</button>)}
 <label className="field">Venue type<select value={category} onChange={e=>setCategory(e.target.value)}><option value="neutral">Special event or neutral site</option><option value="historical">Historical venue</option></select></label>
 <h3 className="spaced">Sports played here</h3><div className="opts">{sports.map(s=><button key={s} aria-pressed={selected.includes(s)} onClick={()=>choose(selected.includes(s)?selected.filter(x=>x!==s):[...selected,s])}><i style={{background:colors[s]}}/>{leagues[s]}</button>)}</div>
 {error&&<p role="alert">{error}</p>}</div>
 {used&&<p className="help">You can remove a personal venue when it has no logged visits.</p>}
 <div className="foot">{original&&!used&&<button className="icon red" aria-label="Remove venue" onClick={()=>ask(true)}><Trash2 size={18}/></button>}<button className="outline" onClick={close}>Cancel</button><button className="primary" disabled={busy||!allowed} onClick={()=>submit({action:'venue',id:original?.id,name,state,city,category,sports:selected,lat:position![0],lon:position![1]})}>Save venue</button></div></Modal>
}
