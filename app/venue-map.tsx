import {useRef,useState,useLayoutEffect,useEffect,useMemo} from 'react'
import {Plus,Minus,Scan,Maximize,Minimize,LocateFixed,Info,Check,ChartNoAxesColumn,ChevronRight} from 'lucide-react'
import {type Venue,type Stats,type Sport,leagues,sports,colors,place,activeVenues,categories,category} from './model'
import {type View,type Pin,type Atlas,merc,home,atlas,background,marker,group} from './atlas'

type Props={picker?:(p:number[])=>void,initial?:number[],zoomStart?:number,list:Venue[],stats:Stats,focus:Venue|null,onVenue:(v:Venue)=>void,hover?:string,active:Sport[],toggle:(s:Sport|null)=>void,full:boolean,onFull:()=>void,onInfo:()=>void,onStats:()=>void}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(x,max))
const delta=(x:number,y:number)=>Math.hypot(x,y)
export default function VenueMap({picker,initial,zoomStart,list,stats,focus,onVenue,hover,active,toggle,full,onFull,onInfo,onStats}:Props){
 const ref=useRef<HTMLCanvasElement>(null)
 const base=useRef<HTMLCanvasElement|null>(null)
 const [box,setBox]=useState({w:0,h:0})
 const {w,h}=box
 const [view,setView]=useState<View>({x:0,y:0,s:0})
 const [map,setMap]=useState<Atlas>()
 const [over,setOver]=useState<Pin>()
 const [tip,setTip]=useState('')
 const [loc,setLoc]=useState<{x:number,y:number}>()
 const [streetReady,street]=useState(false)
 useEffect(()=>{street(false);if(view.s>325){const timer=setTimeout(()=>street(true),180);return ()=>clearTimeout(timer)}},[view])
 const [overlap,setOverlap]=useState<Venue[]>([])
 const pointers=useRef(new Map<number,number[]>())
 const moved=useRef(false)
 const standard=home(w,h)
 const isSized=Boolean(view.s&&h>130)
 const frame=useRef(0)
 const lastBox=useRef(0)
 const pins=useMemo(()=>w&&view.s?group(list,w,h,view,stats.visited,hover||focus?.id):[],[list,w,h,view,stats,hover,focus])
 useLayoutEffect(()=>{
  const el=ref.current!
  const ro=new ResizeObserver(()=>{
   const w=el.clientWidth,h=el.clientHeight
   if(!w||!h)return
   const target=home(w,h),prev=lastBox.current
   lastBox.current=target.s
   setBox({w,h});setView(v=>!v.s||Math.abs(v.s-prev)<.1?target:v)
  })
  ro.observe(el)
  atlas().then(setMap).catch(()=>setTip('Map unavailable. Refresh to retry.'))
  return ()=>{ro.disconnect();cancelAnimationFrame(frame.current)}
 },[])
 useEffect(()=>{if(tip){const t=setTimeout(()=>setTip(''),4200);return ()=>clearTimeout(t)}},[tip])
 function fly(to:View){
  cancelAnimationFrame(frame.current)
  setOver(undefined);setOverlap([])
  const start=performance.now(),from=view
  function draw(time:number){
   const t=1-Math.pow(1-clamp((time-start)/330,0,1),3)
   const s=from.s*Math.pow(to.s/from.s,t)
   setView({s,x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t})
   if(t<1)frame.current=requestAnimationFrame(draw)
  }
  if(from.s&&Math.max(from.s/to.s,to.s/from.s)<18&& !matchMedia('(prefers-reduced-motion: reduce)').matches)frame.current=requestAnimationFrame(draw)
  else setView(to)
 }
 function reset(){fly(initial?{y:merc(initial[0]),x:initial[1],s:zoomStart||2000}:standard)}
 useEffect(()=>{if(picker&&initial&&isSized)setView({y:merc(initial[0]),x:initial[1],s:zoomStart||2000})},[picker,initial,isSized,zoomStart])
 useEffect(()=>{if(picker&&isSized)picker([Math.atan(Math.sinh(-view.y*Math.PI/180))*180/Math.PI,view.x])},[view,isSized,picker])

 const q=list.length+':'+list[0]?.id+':'+list.at(-1)?.id
 useEffect(()=>{
  if(!isSized||focus||!list.length)return
  const xs=list.map(v=>v.lon),ys=list.map(v=>merc(v.lat))
  const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys)
  if(b-a<53&&d-c<34)fly({x:(a+b)/2,y:(d+c)/2,s:Math.max(5,Math.min((w-105)/Math.max(.1,b-a),Math.max(75,h-156)/Math.max(.1,d-c),list.length===1?2000:950))})
  else if(view.s>standard.s*1.25||view.x< -130)reset()
 },[q,isSized])
 useEffect(()=>{
  if(focus&&w&&isSized){
   const s=Math.max(view.s,8000)
   fly({x:focus.lon+(w>510?197:0)/s,y:merc(focus.lat)+(w<=510?(h/2-107)/s:0),s})
  }
 },[focus,isSized])
 function zoom(v:View,factor:number,px=w/2,py=h/2){
  const s=clamp(v.s*factor,Math.max(2,standard.s*.43),27000)
  return {s,x:v.x+(px-w/2)*(1/v.s-1/s),y:v.y+(py-h/2)*(1/v.s-1/s)}
 }
 useEffect(()=>{
  const element=ref.current!
  function wheel(e:WheelEvent){
   e.preventDefault()
   cancelAnimationFrame(frame.current)
   setOver(undefined);setOverlap([])
   setView(v=>zoom(v,Math.exp(-clamp(e.deltaY*(e.deltaMode?14:1),-180,180)*.0027),e.offsetX,e.offsetY))
  }
  element.addEventListener('wheel',wheel,{passive:false})
  return ()=>element.removeEventListener('wheel',wheel)
 },[w,h])
 const pixel=()=>Math.min(window.devicePixelRatio||1,2)
 useLayoutEffect(()=>{
  if(!w||!view.s)return
  const el=base.current!,r=pixel()
  el.width=w*r;el.height=h*r
  const g=el.getContext('2d')!
  g.scale(r,r)
  if(map){
   if(view.s<=325)background(g,map,w,h,view)
   else {
    g.fillStyle='#f5f5f0';g.fillRect(0,0,w,h)
    const ratio=view.s/260
    const backdrop=document.createElement('canvas')
    backdrop.width=Math.ceil(w/ratio);backdrop.height=Math.ceil(h/ratio)
    background(backdrop.getContext('2d')!,map,backdrop.width,backdrop.height,{...view,s:260},false,true)
    g.drawImage(backdrop,0,0,w,h)
   }
  }
 },[w,h,map,view])
 useLayoutEffect(()=>{
  if(!w||!base.current)return
  const el=ref.current!,r=pixel()
  el.width=w*r;el.height=h*r
  const g=el.getContext('2d')!

  g.scale(r,r)
  if(loc){
   g.fillStyle='#2175ff';g.strokeStyle='#fff';g.lineWidth=3
   g.beginPath();g.arc((loc.x-view.x)*view.s+w/2,(loc.y-view.y)*view.s+h/2,8,0,7);g.fill();g.stroke()
  }
  const highlight=hover||over?.vs[0].id||focus?.id
  for(const p of pins)marker(g,p,stats.visited,highlight)
  if(highlight){const pin=pins.find(p=>p.vs.some(v=>v.id===highlight));if(pin)marker(g,pin,stats.visited,highlight)}
 },[map,view,pins,hover,over,focus,loc,w,h,stats])
 function at(x:number,y:number){
  let result:Pin|undefined,d=22
  for(const pin of pins){
   const dist=delta(pin.x-x,pin.y-y)
   if(dist<Math.min(d,pin.r+6)){result=pin;d=dist}
  }
  return result
 }
 function down(e:React.PointerEvent<HTMLCanvasElement>){
  if(e.button!==0)return
  ref.current!.setPointerCapture(e.pointerId)
  setOverlap([]);setOver(undefined);cancelAnimationFrame(frame.current)
  const {offsetX:x,offsetY:y}=e.nativeEvent
  pointers.current.set(e.pointerId,[x,y])
  moved.current=pointers.current.size>1
 }
 function move(e:React.PointerEvent<HTMLCanvasElement>){
  const {offsetX:x,offsetY:y}=e.nativeEvent
  const old=pointers.current.get(e.pointerId)
  if(!old){if(!pointers.current.size&&e.pointerType!=='touch')setOver(at(x,y));return}
  if(!moved.current&&delta(old[0]-x,old[1]-y)<4)return
  moved.current=true;pointers.current.set(e.pointerId,[x,y])
  const other=[...pointers.current].find(([id])=>id!==e.pointerId)?.[1]
  setView(v=>{
   let next=v
   if(other)next=zoom(v,delta(x-other[0],y-other[1])/Math.max(1,delta(old[0]-other[0],old[1]-other[1])),other[0],other[1])
   return {...next,x:clamp(next.x+(other?0:old[0]-x)/next.s,-169,-48),y:clamp(next.y+(other?0:old[1]-y)/next.s,-87,-11)}
  })
 }
 function up(e:React.PointerEvent<HTMLCanvasElement>){
  if(!pointers.current.delete(e.pointerId)||moved.current)return
  const pin=at(e.nativeEvent.offsetX,e.nativeEvent.offsetY)
  if(!pin)return
  if(pin.vs.length===1){onVenue(pin.vs[0]);return}
  const xs=pin.vs.map(v=>v.lon),ys=pin.vs.map(v=>merc(v.lat))
  const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2
  const s=Math.min(27000,Math.max(view.s*2.2,Math.min(w,h)*.42/Math.max(.0001,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))))
  if(view.s>=26999||s===27000&&Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))<.0014)setOverlap(pin.vs)
  else fly({x,y,s})
 }
 function locate(){
  if(!navigator.geolocation)return setTip('Location is unavailable. Search by city instead.')
  setTip('Finding your location…')
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(coords.longitude> -45||coords.longitude< -176||coords.latitude<12||coords.latitude>72){setTip('Your location is outside this map.');return}
   setTip('');const point={x:coords.longitude,y:merc(coords.latitude)};setLoc(point);fly({...point,s:185})
  },()=>setTip('Couldn’t get your location. Allow access or search by city.'),{timeout:10000})
 }
 const label=hover?pins.find(p=>p.vs.some(v=>v.id===hover)):over
 const name=hover?list.find(v=>v.id===hover):label?.vs.length===1?label.vs[0]:undefined
 const tiles:{left:number,top:number,src:string,size:number}[]=[]
 if(view.s>325&&streetReady){
  const z=Math.min(16,Math.round(Math.log2(view.s*360/256))),n=2**z,size=view.s*360/n
  const dx=w/2-(view.x+180)*view.s,dy=h/2-(view.y+180)*view.s
  for(let i=Math.floor(-dx/size);i*size+dx<w;i++)for(let j=Math.floor(-dy/size);j*size+dy<h;j++)
   tiles.push({left:dx+i*size,top:dy+j*size,src:'https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png',size})
 }
 return <section className="map" aria-label="Interactive venue map">
  <canvas className="basecopy" ref={base}/>
  {tiles.length>0&&<div className="tiles">{tiles.map(t=><img key={t.src} alt="" onError={e=>e.currentTarget.style.visibility='hidden'} src={t.src} style={{left:t.left,top:t.top,width:t.size+.55,height:t.size+.55}}/>)}</div>}
  <canvas ref={ref} aria-label="Drag to pan, scroll or pinch to zoom. Find any venue in the searchable list." style={{cursor:over?'pointer':'grab'}} onPointerDown={down} onPointerMove={move} onPointerCancel={e=>pointers.current.delete(e.pointerId)} onPointerUp={up} onPointerLeave={()=>setOver(undefined)} onDoubleClick={e=>{if(!at(e.nativeEvent.offsetX,e.nativeEvent.offsetY))fly(zoom(view,2,e.nativeEvent.offsetX,e.nativeEvent.offsetY))}}/>
  {label&&<div className="maptip" style={{left:clamp(label.x,115,w-115),top:label.y<126?label.y+30:label.y-26,transform:label.y<126?'translateX(-50%)':'translate(-50%,-100%)'}}>{name?<><b>{name.name}</b><span>{place(name)}</span></>:<b>{label.vs.length} venues · Zoom in</b>}</div>}
  {!!overlap.length&&<div className="stack floating"><div>Choose a venue<button aria-label="Close choices" onClick={()=>setOverlap([])}>×</button></div>{overlap.map(v=><button key={v.id} onClick={()=>{setOverlap([]);onVenue(v)}}>{v.name}<small>{categories[category(v)]}</small></button>)}</div>}
  <div className="legend floating">{sports.map(s=><button key={s} title={leagues[s]} aria-pressed={active.includes(s)} className={active.includes(s)?'chosen':active.length?'dim':''} onClick={()=>toggle(s)}><i style={{background:colors[s]}}/>{s}</button>)}{active.length>0&&<button className="clearSports" onClick={()=>toggle(null)}>All</button>}</div>
  <div className="tools"><button className="floating" title={full?'Exit full map':'Full map'} aria-label="Toggle full map" onClick={onFull}>{full?<Minimize/>:<Maximize/>}</button>
  <button className="floating" title="Show my location" aria-label="Show my location" onClick={locate}><LocateFixed/></button>
  <div className="zoom floating"><button title="Zoom in" aria-label="Zoom in" onClick={()=>fly(zoom(view,1.7))}><Plus/></button><button title="Zoom out" aria-label="Zoom out" onClick={()=>fly(zoom(view,1/1.7))}><Minus/></button></div>
  <button className="floating" title="Reset map view" aria-label="Reset map view" onClick={reset}><Scan/></button></div>
  <button className="progress floating" onClick={onStats}><span className="ring" style={{background:'conic-gradient(var(--accent) '+stats.percent+',#eff1f4 0)'}}><span>{stats.percent}</span></span><span className="progtxt"><b>{stats.list.length} <i>/ {activeVenues.length}</i></b><small>Active venues visited</small></span><ChevronRight size={17}/></button>
  {tip&&<div className="tip floating" role="status">{tip}</div>}
  <div className="credits">{tiles.length>0&&<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}<button onClick={onInfo}><Info size={13}/> Map info</button></div>
 </section>
}
