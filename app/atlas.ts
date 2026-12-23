import {colors,sportsAt,tenants,type Sport,type Venue} from './model'
const radians=Math.PI/180
export const merc=(lat:number)=>-Math.asinh(Math.tan(lat*radians))/radians
export type View={x:number,y:number,s:number}
export const home=(w:number,h:number):View=>({x:-96.7,y:merc(39.9),s:Math.max(1,Math.min((w-28)/62,(h-62)/42))})
export type Atlas={paths:Record<string,Path2D>,labels:[string,string,number,number][],cities:[string,number,number,number][]}
let promise:Promise<Atlas>|undefined
export function atlas(){
 if(!promise)promise=fetch('/atlas.json').then(resp=>resp.json() as Promise<Omit<Atlas,'paths'>&Record<string,string>>).then(({labels,cities,...data})=>({labels,cities,paths:Object.fromEntries(Object.entries(data).map(([k,d])=>[k,new Path2D(d as string)]))}))
 return promise
}
export function background(g:CanvasRenderingContext2D,map:Atlas,w:number,h:number,v:View,dark=false,noLabels=false){
 const {x,y,s}=v,water=dark?'#092739':'#b3dbf5',land=dark?'#213e52':'#f8f7f2'
 g.save()
 g.fillStyle=water;g.fillRect(0,0,w,h)
 g.save();g.translate(w/2-x*s,h/2-y*s);g.scale(s/1000,s/1000)
 const path=(k:string,fill?:string,stroke?:string,width=1)=>{
  if(fill){g.fillStyle=fill;g.fill(map.paths[k],'evenodd')}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=1000*width/s;g.stroke(map.paths[k])}
 }
 g.lineJoin='round';g.lineCap='round'
 for(const k of ['mx','other','ca','us'])path(k,k==='us'?land:dark?'#193649':'#efefe9',dark?'#40586a':'#e8e7df',.95)
 if(!dark){
  path('urban','#e6e6e1')
  path('forest','#cde6ca')
  path('lake',water)
  path('river',undefined,'#b5d9ef',s>40?1.2:.7)
  if(s>=18)path('minor',undefined,'#e4e3dd',s>65?1.55:.6)
  path('road',undefined,'#e2dfd6',s>40?2.3:1.15)
  path('road',undefined,'#fff',s>40?1.75:.85)
  if(s>53)path('minor',undefined,'#fff',1.1)
 }
 for(const k of ['mx','ca','us'])path(k,undefined,dark?'#4c6373':'#b6bbc0',dark?1:.8)
 g.restore()
 if(!noLabels){
  const used:number[][]=[]
  const label=(name:string,lon:number,lat:number,size:number,col:string,weight=600,spacing=0,ital=false)=>{
   const px=w/2+(lon-x)*s,py=h/2+(merc(lat)-y)*s
   if(px<-100||px>w+100||py<-30||py>h+30)return
   g.font=(ital?'italic ':'')+weight+' '+size+'px Inter, sans-serif'
   g.letterSpacing=spacing+'px';g.textAlign='center';g.textBaseline='middle'
   const hw=g.measureText(name).width/2+2
   if(px+hw>w||px-hw<0||used.some(([a,b,c])=>Math.abs(a-px)<c+hw&&Math.abs(b-py)<size+2))return
   used.push([px,py,hw])
   g.strokeStyle='rgba(255,255,255,0.83)';g.lineJoin='round';g.lineWidth=2.8
   if(!ital)g.strokeText(name,px,py)
   g.fillStyle=col;g.fillText(name,px,py)
  }
  if(s<40&&s>=9){
   label('CANADA',-97,52.2,16,'#89959a',650,4)
   label('MEXICO',-103,24.2,15,'#92989b',650,3)
   label('Gulf of Mexico',-89.9,25,13,'#5997b8',500,1,true)
   label('Atlantic Ocean',-70.5,33,14,'#5997b8',500,1,true)
   label('Pacific Ocean',-123.5,30.3,14,'#5997b8',500,1,true)
  }
  if(s>=10&&s<110)for(const [name,code,lon,lat] of map.labels){
   if(s<21&&['AB','MB','SK','BC','ON','QC','MA','RI','DE','NJ','DC','VT','NH','CT','MD'].includes(code))continue
   if(s<12&&['WV','IN','KY','TN','SC','OH','MS','NV','AL','ME','IA','ID'].includes(code))continue
   const n=s<15&&name.length>8?code:name.toUpperCase()
   label(n,lon,lat,s<15?9.5:s<24?10.5:12,'#8a9094',570,s<20?.8:1.2)
  }
  for(const [name,lon,lat,pop] of map.cities){
   if(pop<(s<10?3500000:s<15?2700000:s<27?1750000:s<60?420000:s<100?180000:0))continue
   label(name,lon,lat-16*Math.cos(lat*radians)/s,s<25?11.5:13,'#585f65',560)
  }
 }
 g.restore()
}
export type Pin={x:number,y:number,vs:Venue[],r:number}
export function group(items:Venue[],w:number,h:number,v:View,visited:Set<string>,hover?:string){
 const list:Pin[]=[]
 const order=[...items].sort((a,b)=>Number(visited.has(b.id))-Number(visited.has(a.id))||Number(a.teams[0].league.startsWith('C'))-Number(b.teams[0].league.startsWith('C')))
 for(const item of order){
  const x=w/2+(item.lon-v.x)*v.s,y=h/2+(merc(item.lat)-v.y)*v.s
  if(x< -42||x>w+42||y< -42||y>h+42)continue
  const min=v.s<10?29:v.s<20?33:35
  let pin:Pin|undefined,dist=min
  for(const p of list){
   const d=Math.hypot(x-p.x,y-p.y)
   if(d<dist){dist=d;pin=p}
  }
  if(!pin){list.push({x,y,vs:[item],r:v.s<11?5.8:v.s<20?7.5:9});continue}
  pin.vs.push(item)
  pin.r=pin.vs.length>9?14:12
 }
 const weight=(p:Pin)=>p.vs.some(t=>t.id===hover)?4:p.vs.some(t=>visited.has(t.id))?3:p.vs.length>1?2:1
 return list.sort((a,b)=>weight(a)-weight(b))
}
export function marker(g:CanvasRenderingContext2D,p:Pin,visited:Set<string>,hover?:string){
 const {vs,x,y}=p,active=vs.some(t=>t.id===hover),hit=vs.some(t=>visited.has(t.id))
 const single=vs.length===1,parts=single?tenants(vs[0]).map(t=>t.league):[...new Set(vs.flatMap(v=>sportsAt(v)))].sort()
 const r=p.r+(active?3:hit?2:0)
 g.save();g.translate(x,y)
 function circle(rad:number,c:string){
  g.fillStyle=c;g.beginPath();g.arc(0,0,rad,0,2*Math.PI);g.fill()
 }
 if(active){circle(r+6,'rgba(21,36,55,.2)')}
 g.shadowColor='rgba(27,43,59,.32)';g.shadowBlur=4;g.shadowOffsetY=1.8
 circle(r+1.8,active?'#1a2434':'#fff')
 g.shadowColor='transparent'
 if(parts.length===1)circle(r,colors[parts[0]])
 else{
  circle(r,colors[parts[0]])
  const offset=single?-.26*Math.PI:-.5*Math.PI
  parts.forEach((k:Sport,i)=>{
   const a=offset+2*Math.PI*i/parts.length,b=a+2*Math.PI/parts.length
   g.beginPath();g.moveTo(0,0);g.arc(0,0,r,a,b+.025);g.closePath();g.fillStyle=colors[k];g.fill()
  })
  if(single)for(let i=0;i<parts.length;i++){
   const a=offset+2*Math.PI*i/parts.length
   g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r,Math.sin(a)*r);g.strokeStyle='white';g.lineWidth=1.65;g.stroke()
  }
 }
 if(!single){
  circle(r-3.5,hit?'#152537':'white')
  g.fillStyle=hit?'white':'#172134';g.textAlign='center';g.textBaseline='middle'
  g.font='bold '+(r<13?11:12)+'px Inter, sans-serif'
  g.fillText(String(vs.length),0,.8)
 }
 if(hit&&single){
  circle(r-2.3,'#152537')
  g.beginPath();g.moveTo(-3.4,.1);g.lineTo(-1,2.45);g.lineTo(3.5,-2.6);g.lineCap='round'
  g.lineWidth=2;g.strokeStyle='white';g.stroke()
 }
 g.restore()
}
