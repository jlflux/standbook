import {useState} from 'react'
import {Cloud,Download,Upload} from 'lucide-react'
import {Modal} from './ui'
import {type Journal,type Snapshot,download,parseBackup,localJournal,merge} from './journal'

type Props={current:Snapshot,close:()=>void,auth:(password?:string)=>Promise<void>,save:(journal:Journal)=>Promise<void>}
export function Backups({current,close,auth,save}:Props){
 const {mode,journal}=current
 const [password,setPassword]=useState(''),[text,setText]=useState(''),[busy,wait]=useState(false),[error,fail]=useState('')
 const [incoming,preview]=useState<Journal>()
 const cloud=mode==='cloud'
 async function action(f:()=>Promise<void>){
  wait(true);fail('')
  try{await f()}catch(e){fail(e instanceof SyntaxError?'This is not a JSON backup. Choose a Standbook journal.':(e as Error).message)}
  finally{wait(false)}
 }
 const merged=incoming?merge(journal,incoming):null
 return <Modal title="Backups & sync" close={()=>!busy&&close()}>
 <div className="body backups">
 <h3>{cloud?'Private cloud journal':'Saved in this browser'}</h3>
 <p>{journal.visits.length} log entries · {journal.checks.length} manual team checks · {journal.custom.length} personal venues</p>
 <button className="outline" onClick={()=>download(journal)} disabled={busy}><Download size={17}/>Export backup</button>
 {incoming&&merged?<section>
 <h3>Merge into {cloud?'your cloud journal':'this browser'}?</h3>
 <p>This adds {merged.visits.length-journal.visits.length} entries, {merged.checks.length-journal.checks.length} team checks and {merged.custom.length-journal.custom.length} venues. Existing entries with the same IDs stay as they are.</p>
 <button className="primary" disabled={busy} onClick={()=>action(()=>save(incoming))}>Merge backup</button>
 <button className="outline" disabled={busy} onClick={()=>{preview(undefined);fail('')}}>Cancel</button>
 </section>:<>
 <section><h3>Import a journal</h3>
 <p>Choose a Standbook backup or paste the JSON from your original journal. You’ll see a preview before merging.</p>
 <input aria-label="Choose backup" disabled={busy} type="file" accept=".json,.txt,application/json" onChange={e=>{
   const file=e.currentTarget.files?.[0];e.currentTarget.value=''
   if(file)action(async()=>{if(file.size>8000000)throw Error('Choose a backup under 8 MB.');preview(parseBackup(JSON.parse(await file.text())))})
 }}/>
 <details><summary>Paste journal JSON</summary>
 <label className="field"><textarea aria-label="Journal JSON" rows={3} value={text} onChange={e=>setText(e.target.value)} placeholder="Paste your journal here"/></label>
 <button type="button" className="outline" disabled={!text.trim()||busy} onClick={()=>action(async()=>preview(parseBackup(JSON.parse(text))))}><Upload size={16}/>Preview backup</button></details></section>
 <section><h3>Sync across browsers</h3>
 {cloud?<><p>You’re signed in. Open this deployment on another browser and use the same password. Local entries stay separate until you merge them.</p>
 <button disabled={busy} className="outline" onClick={()=>action(async()=>preview(localJournal()))}>Import this browser’s data</button>
 <button disabled={busy} className="outline" onClick={()=>action(()=>auth())}>Sign out</button></>:mode==='locked'?<form onSubmit={e=>{e.preventDefault();action(()=>auth(password))}}>
 <p>Unlock your private journal. This browser’s local entries stay separate until you choose to merge them.</p>
 <label className="field">Sync password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
 <button className="primary" disabled={busy||!password}><Cloud size={17}/>Unlock sync</button>
 </form>:<p>{mode==='incomplete'?'Sync configuration is incomplete. ':''}Use a backup to move between browsers. To enable automatic sync, connect a private Vercel Blob store and set STANDBOOK_PASSWORD on the server. See the repository README for setup.</p>}
 </section>
 </>}
 {error&&<p role="alert">{error}</p>}
 </div>
 <div className="foot"><button className="outline" disabled={busy} onClick={close}>Done</button></div>
 </Modal>
}
