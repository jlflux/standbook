import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {getStats,venues,allTeams,activeVenues,extras} from '../app/model.ts'
import {parseBackup,changeJournal,merge,writeJournal,readJournal} from '../app/journal.ts'
import {createHandler} from '../api/journal.js'
const journal=()=>({name:'Test fan',visits:[],checks:[],custom:[]})
const id=name=>venues.find(v=>v.name===name).id
const game=(venue,teams=[],regular=null)=>({action:'save',venue:id(venue),kind:'game',date:'',note:'',teams,regular})
const check=team=>({action:'check',team,on:true})

test('directory, asset coverage and identifiers',()=>{
 assert.equal(activeVenues.length,754)
 assert.equal(venues.length,916)
 assert.equal(extras.filter(v=>v.category==='historical').length,135)
 assert.equal(new Set(venues.map(v=>v.id)).size,venues.length)
 assert.ok(venues.every(v=>v.teams.length&&v.lat&&v.lon&&(!v.photo||existsSync('public/stadiums/'+v.photo))))
 assert.equal(allTeams.size,1226)
})
test('repeat visits, former buildings, independent checks and name changes',()=>{
 let j=journal()
 const al=['CFB|Alabama Crimson Tide|']
 for(const act of [game('Turner Field',['MLB|Atlanta Braves|']),game('Legacy Arena',['NBA|Houston Rockets|']),
    game('Legion Field',al),game('Bryant–Denny Stadium',al,{holder:true,from:'1991',to:''}),
    game('Bryant–Denny Stadium',al),game('Madison Square Garden',['NBA|New York Knicks|']),
    check('NBA|Charlotte Bobcats|'),check('NBA|Charlotte Hornets|')])j=changeJournal(j,act)
 const stats=getStats(j.visits,j.checks)
 assert.equal(stats.complete.length,5)
 assert.equal(stats.list.length,2)
 assert.equal(stats.groups.size,5)
 assert.equal(stats.seen.size,6)
 assert.equal(stats.visited.has(id('Center Parc Stadium')),false)
 assert.equal(stats.breakdown.find(b=>b.s==='NBA').teams,3)
 const imported=parseBackup(JSON.parse(JSON.stringify(j)))
 assert.deepEqual(merge(j,imported),j)
 assert.equal(imported.visits.find(v=>v.regular).regular.from,'1991')
})
test('custom sites and an older hosted backup survive export and reimport',()=>{
 let j=changeJournal(journal(),{action:'venue',name:'Festival Court',city:'Boston',state:'MA',lat:42,lon:-71,category:'neutral',sports:['CBB']})
 const vid=j.custom[0].id
 j=changeJournal(j,{...game('Fenway Park'),venue:vid,kind:'concert',note:'Tour'})
 assert.throws(()=>changeJournal(j,{action:'removeVenue',id:vid}))
 const restored=parseBackup({...j,checks:undefined,visits:[...j.visits,{id:randomUUID(),kind:'stop',venue:id('Fenway Park'),teams:[],date:'',note:'Shop',updated:1}]})
 assert.equal(restored.visits.length,2)
 assert.equal(getStats(restored.visits,[],restored.custom).list.length,1)
 assert.equal(merge(restored,j).visits.length,2)
 assert.throws(()=>parseBackup({...j,custom:[]}))
 assert.throws(()=>parseBackup({...j,checks:['invalid']}))
})
test('local saves persist through a page reload and preserve independent changes',async t=>{
 const db=new Map()
 t.mock.method(globalThis,'fetch',async()=>Response.json({mode:'local'}))
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)},configurable:true})
 const local=await readJournal()
 await writeJournal(local,game('Fenway Park',['MLB|Boston Red Sox|']))
 await writeJournal(local,check('MLB|Los Angeles Angels|'))
 const restored=await readJournal()
 assert.equal(restored.journal.visits.length,1)
 assert.equal(restored.journal.checks.length,1)
 delete globalThis.localStorage
})
// Simulate the documented private object store and independent cookie jars.
function setup(env){
 let current=null
 const store={
  async get(name,options){
   assert.equal(options.access,'private');assert.equal(options.useCache,false)
   if(!current)return null
   return {statusCode:200,blob:{etag:current.version},stream:new Response(current.data).body}
  },
  async put(name,data,options){
   assert.equal(options.access,'private')
   if(current&&(!options.allowOverwrite||options.ifMatch!==current.version))throw Error('already exists')
   current={data,version:randomUUID()}
   return {etag:current.version}
  }
 }
 const handler=createHandler(store,env)
 return ()=>{
  let cookie=''
  return async(body,origin='same-origin')=>{
   let result
   const req={method:body?'POST':'GET',headers:{'content-type':'application/json','sec-fetch-site':origin,cookie},body}
   const res={setHeader:(name,value)=>{if(name==='Set-Cookie'){assert.match(value,/HttpOnly; Secure; Path=\/; SameSite=Strict/);cookie=value.split(';')[0]}},
    end:x=>{result={code:res.statusCode,...JSON.parse(x)}}}
   await handler(req,res)
   return result
  }
 }
}
test('anonymous visitors cannot read or write the owner journal',async()=>{
 const secret=randomUUID()
 const browser=setup({STANDBOOK_PASSWORD:secret,BLOB_READ_WRITE_TOKEN:'test'})
 const a=browser(),b=browser(),anon=browser()
 assert.equal((await anon()).mode,'locked')
 assert.equal((await anon({action:'login',password:'wrong'})).code,401)
 assert.equal((await anon({action:'write',version:null,journal:journal()})).code,401)
 for(const device of [a,b])assert.equal((await device({action:'login',password:secret})).code,200)
 assert.equal((await a()).journal,null)
 const update={action:'write',version:null,journal:changeJournal(journal(),game('Turner Field'))}
 assert.equal((await a(update)).code,200)
 const second=await b()
 assert.equal(second.journal.visits.length,1)
 assert.equal((await b(update)).code,409)
 assert.equal((await b({...update,version:second.version,journal:changeJournal(second.journal,check('NBA|Charlotte Bobcats|'))})).code,200)
 assert.equal((await a({...update,version:second.version})).code,409)
 assert.deepEqual((await a()).journal.checks,['NBA|Charlotte Bobcats|'])
 assert.equal((await b(update,'cross-site')).code,403)
 assert.equal((await anon()).journal,undefined)
 await b({action:'logout'})
 assert.equal((await b()).mode,'locked')
})
test('without cloud setup the server never accepts journal writes',async()=>{
 for(const env of [{},{BLOB_READ_WRITE_TOKEN:'test'}]){
  const visitor=setup(env)()
  assert.equal((await visitor()).mode,env.BLOB_READ_WRITE_TOKEN?'incomplete':'local')
  assert.equal((await visitor({action:'write',journal:journal()})).code,503)
 }
})
