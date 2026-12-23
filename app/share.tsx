import {useEffect,useState,useRef} from 'react'
import {Download,Share2,ChevronLeft,ChevronRight} from 'lucide-react'
import {atlas,background,merc,marker,type Atlas} from './atlas'
import {type Stats,type Sport,type Venue,sports,colors,sportsAt,leagues,activeVenues,teamName,allTeams,franchise,place,category,pct} from './model'
import {Modal} from './ui'
const modes=['Travel map','Scorecard','Venue list','Teams seen']
function seenNames(stats:Stats,filter:Sport|''){
 return [...stats.seen].filter(k=>!filter||k.startsWith(filter+'|')).sort((a,b)=>a.localeCompare(b))
}
const white='#f8faff',orange='#ff623b',soft='#aabacf',ink='#101e31'
function draw(el:HTMLCanvasElement,a:Atlas,stats:Stats,title:string,mode:number,pg:number,filter:Sport|'',square:boolean,scope:string){
 const g=el.getContext('2d')!,H=el.height,W=el.width
 const info=stats.breakdown.find(x=>x.s===filter)
 const list=stats.complete.filter(t=>(scope==='all'||category(t)===scope)&&(!filter||sportsAt(t).includes(filter)))
 const active=scope==='active'
 const scopeName=scope==='all'?'ALL-TIME':scope==='historical'?'HISTORICAL':scope==='neutral'?'SPECIAL EVENT':'ACTIVE'
 const total=info?.count??activeVenues.length
 const accent=filter?colors[filter]:orange
 function block(x:number,y:number,w:number,h:number,c:string,r=0){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function label(txt:string,x:number,y:number,sz:number,color:string,cond=false,bold=700,align:CanvasTextAlign='left',max=960){
  g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic'
  g.font=cond?'italic 800 '+sz+'px Barlow':bold+' '+sz+'px Inter, sans-serif'
  g.fillText(txt,x,y,max)
 }
 block(0,0,W,H,ink)
 for(let i=0;i<6;i++)block(180*i,0,180,14,colors[sports[i]])
 for(let i=0;i<9;i++){g.save();g.translate(772+48*i,14);g.transform(1,0,-.41,1,0,0);block(0,0,19,130,'#192b42');g.restore()}
 label('STANDBOOK',58,92,58,white,true)
 label(title,1020,88,30,white,false,650,'right',600)
 const names=seenNames(stats,filter)
 const uniqueCount=new Set(names.map(k=>franchise.get(k))).size
 const headline=mode===3?(filter?leagues[filter].toUpperCase()+' TEAMS':'TEAMS I’VE SEEN'):filter?(filter==='CFB'?'COLLEGE FOOTBALL':filter==='CBB'?'COLLEGE HOOPS':filter)+' VENUES':['MY VENUE MAP','MY SPORTS PASSPORT','WHERE I’VE BEEN'][mode]
 label(headline,50,219,119,white,true,800,'left',966)
 const start=mode===2?325:300
 if(mode===0){
  const height=H-592
  g.save();g.translate(0,start-36);g.beginPath();g.rect(0,0,W,height);g.clip()
  const us=list.filter(v=>v.state!=='HI')
  const west=Math.min(-125,...us.map(v=>v.lon)),east=Math.max(-67,...us.map(v=>v.lon))
  const north=merc(Math.max(49,...us.map(v=>v.lat))),south=merc(Math.min(24,...us.map(v=>v.lat)))
  const view={x:(east+west)/2,y:(north+south)/2,s:Math.min((W-95)/(east-west),(height-50)/(south-north))}
  background(g,a,W,height,view,true,true)
  for(const v of us)marker(g,{vs:[v],x:W/2+(v.lon-view.x)*view.s,y:height/2+(merc(v.lat)-view.y)*view.s,r:10},new Set())
  if(list.some(v=>v.state==='HI')){
   block(0,height-124,166,124,ink)

   label('HAWAII',30,height-30,23,white)
   list.filter(v=>v.state==='HI').forEach((v,i)=>marker(g,{vs:[v],x:53+33*i,y:height-82,r:11},new Set()))
  }
  g.restore()
  if(!filter)sports.forEach((s,i)=>{block(64+162*i,H-284,21,21,colors[s],11);label(s,96+162*i,H-261,26,soft)})
  else label(leagues[filter].toUpperCase()+'  /  '+(info?.ever||0)+' TEAMS SEEN',55,H-264,28,soft)
  ;[[active?list.length+' / '+total:String(list.length),scopeName+' VENUES'],active?[pct(list.length,total),'VISITED']:[String(new Set(list.map(place)).size),'CITIES'],[String(new Set(list.map(v=>v.state)).size),'STATES & PROVINCES']].forEach(([n,k],i)=>{
   label(n,57+333*i,H-124,92,i===0?accent:white,true,800,'left',304);label(k,62+333*i,H-69,25,soft)
  })
 }else if(mode===1){
  label(stats.list.length+' / '+activeVenues.length+' ACTIVE   •   '+stats.percent+'   •   '+stats.complete.length+' ALL-TIME',60,292,33,orange)
  const row=(H-510)/6
  stats.breakdown.forEach((b,i)=>{
   const y=340+i*row
   block(60,y+3,22,22,colors[b.s],11)
   label(leagues[b.s],102,y+27,34,white)
   label(b.hits+' / '+b.count+' venues',651,y+27,28,soft,false,600,'right')
   label(b.ever+(b.ever===1?' team seen':' teams seen'),1014,y+27,28,white,false,600,'right')
   block(60,y+row*.54,874,14,'#2d4158',7)
   if(b.hits)block(60,y+row*.54,Math.max(6,874*b.hits/b.count),14,colors[b.s],7)
   label(b.percent,1017,y+row*.54+16,23,soft,false,650,'right')
  })
  block(60,H-155,960,103,'#20334a',14)
  label(stats.top.length?'MOST TEAMS SEEN':'TEAMS SEEN',86,H-92,29,soft)
  label(stats.top.length?stats.top.join(' / ')+'   × '+stats.most:'0',984,H-84,52,white,true,800,'right',515)
 }else{
  const teams=mode===3
  const count=teams?names.length:list.length
  const pages=Math.max(1,Math.ceil(count/10))
  const summary=teams?uniqueCount+' UNIQUE TEAM'+(uniqueCount===1?'':'S')+(uniqueCount!==count?'   /   '+count+' NAMES':''):
    active?list.length+' OF '+total+' ACTIVE VENUES    /    '+pct(list.length,total):list.length+' '+scopeName+' VENUE'+(list.length===1?'':'S')
  label(summary,60,290,32,accent)
  if(pages>1)label((pg+1)+' / '+pages,1018,290,28,soft,false,600,'right')
  const entries=teams?names.map(k=>{
    const t=allTeams.get(k)!
    return {name:teamName(t),sport:t.league,desc:t.current?'Now '+t.current:t.former?'Historical':leagues[t.league]}
   }):list.map(v=>({name:v.name,sport:filter||v.teams[0].league,desc:(v.category?(v.category==='historical'?'Historical · ':'Event · '):'')+place(v)}))
  const slice=entries.slice(10*pg,10*pg+10)
  const top=326,space=H-top-65,short=slice.length<=5,step=Math.min(151,space/Math.max(1,slice.length))
  if(!count)label(teams?'Check off a team to start your list.':'Your first venue goes here.',58,425,39,soft)
  slice.forEach((v,i)=>{
   const y=top+i*step,mid=y+step/2,color=colors[v.sport]
   block(56,y,967,2,'#2d4158')
   if(short){
    block(60,mid-38,120,76,color,10)
    label(v.sport,119,mid+13,38,ink,true,800,'center',105)
    label(v.name,212,mid-2,47,white,false,755,'left',801)
    label(v.desc,214,mid+38,29,soft,false,550,'left',798)
   }else{
    block(60,mid-12,24,24,color,12)
    label(v.name,106,mid+12,35,white,false,720,'left',570)
    label(v.desc,1018,mid+10,27,soft,false,550,'right',307)
   }
  })
  const below=top+Math.max(1,slice.length)*step+25,remaining=H-below-45
  if(slice.length&&remaining>(teams?236:180)){
   if(!teams){
    const us=list.slice(pg*10,pg*10+10)
    const west=Math.min(-125,...us.map(v=>v.lon)),east=Math.max(-67,...us.map(v=>v.lon))
    const north=merc(Math.max(49,...us.map(v=>v.lat))),south=merc(Math.min(24,...us.map(v=>v.lat)))
    const view={x:(east+west)/2,y:(north+south)/2,s:Math.min(880/(east-west),(remaining-38)/(south-north))}
    g.save();g.translate(0,below);g.beginPath();g.rect(0,0,W,remaining);g.clip()
    background(g,a,W,remaining,view,true,true)
    for(const v of us)marker(g,{vs:[v],x:W/2+(v.lon-view.x)*view.s,y:remaining/2+(merc(v.lat)-view.y)*view.s,r:12},new Set())
    g.restore()
   }else{
    const grid=remaining>365,cols=grid?3:6,w=960/cols,h=Math.min(225,(remaining-45)/(grid?2:1))
    stats.breakdown.forEach((b,i)=>{
     const x=60+(i%cols)*w,y=H-55-h*(grid?2:1)+Math.floor(i/cols)*h
     block(x,y,w-14,h-14,'#1b3049',14)
     label(String(b.ever),x+(w-14)/2,y+h*.57,Math.round(h*.49),colors[b.s],true,800,'center',w-44)
     label(b.s,x+(w-14)/2,y+h*.79,27,white,false,660,'center')
    })
    label('ALL SPORTS   /   UNIQUE TEAMS',60,H-h*(grid?2:1)-75,25,soft)
   }
  }

 }
}
export default function Share({stats,name,close}:{stats:Stats,name:string,close:()=>void}){
 const [scope,scopeTo]=useState('all')
 const [url,setUrl]=useState('')
 const [mode,set]=useState(0),[title,setTitle]=useState(name),[format,setFormat]=useState(false),[filter,choose]=useState<''|Sport>(''),[page,turn]=useState(0),[ready,ok]=useState(false),[error,fail]=useState(''),[canShare,setCanShare]=useState(false)
 const ref=useRef<HTMLCanvasElement>(null)
 const max=Math.max(1,Math.ceil((mode===3?seenNames(stats,filter).length:stats.complete.filter(t=>(scope==='all'||category(t)===scope)&&(!filter||sportsAt(t).includes(filter))).length)/10))
 useEffect(()=>{
  setCanShare(!!navigator.canShare?.({files:[new File([''],'visits.png',{type:'image/png'})]}))
  let valid=true,src='';ok(false);setUrl('')
  Promise.all([atlas(),document.fonts.load('italic 800 50px Barlow'),document.fonts.ready]).then(([a])=>{
   if(valid&&ref.current){draw(ref.current,a,stats,title,mode,page,filter,format,scope);
   ref.current.toBlob(blob=>{
    if(!valid||!blob)return
    src=URL.createObjectURL(blob);setUrl(src);ok(true)
   },'image/png')}
  }).catch(()=>fail('The preview couldn’t load. Please refresh and try again.'))
  return ()=>{valid=false;if(src)URL.revokeObjectURL(src)}
 },[stats,mode,title,format,filter,page,scope])
 const file='Standbook-'+modes[mode].replace(' ','-')+(filter?'-'+filter:'')+(mode===0||mode===2?'-'+scope:'')+(mode>=2?'-'+(page+1):'')+'.png'
 function share(){ref.current!.toBlob(async b=>{if(b){try{await navigator.share({files:[new File([b],file,{type:'image/png'})]})}catch(e){if((e as Error).name!=='AbortError')fail('Sharing unavailable. Download the PNG to share it.')}}})}
 return <Modal wide title="Share stats" close={close}><div className="shareArea"><div className="preview">
 {url&&<img alt="Social graphic preview" src={url}/>}<canvas hidden ref={ref} width={1080} height={format?1080:1350}/>
 {mode>=2&&max>1&&<div className="pager"><button className="icon" aria-label="Previous page" disabled={!page} onClick={()=>turn(page-1)}><ChevronLeft/></button>{page+1} of {max}<button className="icon" aria-label="Next page" disabled={page===max-1} onClick={()=>turn(page+1)}><ChevronRight/></button></div>}
 </div>
 <div className="options"><h3>Graphic</h3><div className="choices">{modes.map((m,i)=><button aria-pressed={mode===i} key={m} onClick={()=>{set(i);turn(0);if(i===1)choose('')}}>{m}</button>)}</div>
 {(mode===0||mode===2)&&<label className="field">Venues<select value={scope} onChange={e=>{turn(0);scopeTo(e.target.value)}}><option value="all">All-time visits</option><option value="active">Active progress</option><option value="historical">Historical venues</option><option value="neutral">Special events</option></select></label>}
 {mode!==1&&<label className="field">Sport<select value={filter} onChange={e=>{turn(0);choose(e.target.value as Sport)}}><option value="">All sports</option>{sports.map(s=><option key={s} value={s}>{leagues[s]}</option>)}</select></label>}
 <label className="field">Name on graphic<input value={title} maxLength={45} onChange={e=>setTitle(e.target.value)} placeholder="Leave blank to hide"/></label>
 <label className="field">Size<select value={String(+format)} onChange={e=>setFormat(e.target.value==='1')}><option value="0">Portrait · 1080 × 1350</option><option value="1">Square · 1080 × 1080</option></select></label>
 <a className="primary" href={url||undefined} download={file} aria-disabled={!ready}><Download size={18}/>{mode>=2&&max>1?'Download page '+(page+1):'Download PNG'}</a>
 {canShare&&<button className="outline" onClick={share} disabled={!ready}><Share2 size={17}/>Share image</button>}
 {error&&<p role="alert">{error}</p>}</div></div></Modal>
}
