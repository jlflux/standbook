// Keep credited photos in small independent archives. No network is needed at build time.
import {readFileSync, readdirSync, writeFileSync, mkdirSync, unlinkSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
const image=/^[a-z0-9-]+\.(jpg|png|webp)$/
const archive=/^venues-\d+\.json\.gz$/
const folder='public/stadiums'
const names=new Set(['venues','history'].flatMap(file=>JSON.parse(readFileSync('app/'+file+'.json','utf8')).map(v=>v.photo).filter(Boolean)))
mkdirSync(folder,{recursive:true})
mkdirSync('assets',{recursive:true})
if (process.argv.includes('--pack')) {
  let files={},size=0,index=0
  const flush=()=>{
    if(!size) return
    const file='assets/venues-'+String(++index).padStart(3,'0')+'.json.gz'
    writeFileSync(file,gzipSync(JSON.stringify(files),{level:5}))
    size=0; files={}
  }
  for (const name of [...names].sort()){
    if(!image.test(name))throw Error('Invalid photo name')
    const data=readFileSync(folder+'/'+name)
    if(size+data.byteLength>1750000)flush()
    files[name]=data.toString('base64')
    size+=data.byteLength
  }
  flush()
  for(const f of readdirSync('assets').filter(f=>archive.test(f))){
    if(Number(f.split('-')[1].split('.')[0])>index)unlinkSync('assets/'+f)
  }
} else {
  let count=0
  for(const f of readdirSync('assets').filter(f=>archive.test(f)).sort()){
    const files=JSON.parse(gunzipSync(readFileSync('assets/'+f)).toString())
    for(const [name,data] of Object.entries(files)){
      if(!image.test(name)||!names.delete(name))throw Error('Unexpected photo '+name)
      writeFileSync(folder+'/'+name,Buffer.from(data,'base64'))
      count++
    }
  }
  if(names.size)throw Error('Missing photos for '+[...names].join(', '))
  console.log(count+' venue photos ready')
}
