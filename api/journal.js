import {get, put, BlobPreconditionFailedError} from '@vercel/blob'
import {randomBytes, createHmac, timingSafeEqual, createHash} from 'node:crypto'

const filename='standbook/v1/journal.json'
const cookieName='__Host-standbook'
const month=30*24*60*60
const maxBytes=3_000_000
const digest = value => createHash('sha256').update(value).digest()
const same = (a,b) => timingSafeEqual(digest(a),digest(b))
function sessionSignature(password,payload){
  return createHmac('sha256',password).update('standbook/session/'+payload).digest('base64url')
}
function authenticated(req,password){
  const token=(req.headers.cookie||'').split(/;\s*/).find(k=>k.startsWith(cookieName+'='))?.slice(cookieName.length+1)
  if(!token)return false
  const [end,nonce,signature]=token.split('.')
  return Boolean(signature && Number(end)>Date.now() && same(signature,sessionSignature(password,end+'.'+nonce)))
}
function setSession(res,password){
  const payload=(Date.now()+month*1000)+'.'+randomBytes(24).toString('base64url')
  const token=password ? payload+'.'+sessionSignature(password,payload) : ''
  res.setHeader('Set-Cookie',cookieName+'='+token+'; HttpOnly; Secure; Path=/; SameSite=Strict; Max-Age='+(password?month:0))
}

// Private one-profile storage. Browser-only deployments never receive journal contents.
export function createHandler(store,env){
  return async function handler(req,res){
    const password=env.STANDBOOK_PASSWORD||''
    const mode=!password&&!env.BLOB_READ_WRITE_TOKEN?'local':
      password.length>=16 && env.BLOB_READ_WRITE_TOKEN?'cloud':'incomplete'
    res.setHeader('Cache-Control','private, no-store, max-age=0')
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.setHeader('Vary','Cookie')
    const reply=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))}
    const fail=(code,error)=>reply(code,{error})
    if(req.headers['sec-fetch-site']==='cross-site')return fail(403,'Open Standbook directly.')
    if(!['GET','POST'].includes(req.method))return fail(405,'Unsupported method.')
    if(req.method==='POST'&&!req.headers['content-type']?.startsWith('application/json'))return fail(415,'JSON required.')
    const body=req.method==='POST'?req.body:null
    if(body?.action==='logout'){setSession(res,null);return reply(200,{mode})}
    if(mode!=='cloud')return req.method==='GET'?reply(200,{mode}):fail(503,'Cloud sync is not configured.')
    if(body?.action==='login'){
      if(typeof body.password!=='string'||!same(password,body.password))return fail(401,'Incorrect sync password.')
      setSession(res,password)
      return reply(200,{ok:true})
    }
    if(!authenticated(req,password)){
      return req.method==='GET'?reply(200,{mode:'locked'}):fail(401,'Unlock your synced journal again.')
    }
    try{
      if(req.method==='GET'){
        const file=await store.get(filename,{access:'private',useCache:false})
        if(!file)return reply(200,{mode,version:null,journal:null})
        if(file.statusCode!==200||!file.blob.etag)throw Error('Read failed')
        return reply(200,{mode,version:file.blob.etag,journal:await new Response(file.stream).json()})
      }
      const j=body?.journal
      if(body?.action!=='write'||!(body.version===null || typeof body.version==='string'&&body.version.length>0)
        ||typeof j?.name!=='string'||!Array.isArray(j.visits)||!Array.isArray(j.checks)||!Array.isArray(j.custom))
        return fail(400,'Invalid journal.')
      const data=JSON.stringify(j)
      if(Buffer.byteLength(data)>maxBytes)return fail(413,'This journal exceeds the 3 MB sync limit. Export a backup.')
      const result=await store.put(filename,data,{
        access:'private',contentType:'application/json',addRandomSuffix:false,
        ...(body.version===null?{allowOverwrite:false}:{ifMatch:body.version,allowOverwrite:true})
      })
      return reply(200,{version:result.etag})
    }catch(e){
      if(e instanceof BlobPreconditionFailedError||/already exists/i.test(e?.message||''))return fail(409,'The journal changed elsewhere. Refresh and retry.')
      return fail(503,'Cloud save unavailable. Check your private Blob connection and retry.')
    }
  }
}
export default createHandler({get,put},process.env)
