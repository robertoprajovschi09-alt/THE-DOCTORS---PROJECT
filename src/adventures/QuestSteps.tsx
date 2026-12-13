import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera, Check, Image as Picture, Lightbulb, MapPin, PencilLine, ScanLine } from 'lucide-react'
import type { Action, Offer } from '../passport/types'
import type { Station } from './quests'
import { tasksFor, type Task } from './challenge'
import { Planet } from './Planet'
import { Scanner } from './Scanner'
import v from './Journey.module.css'
import s from './QuestSteps.module.css'

export function Arrival({busy,ready,error,confirm,cancel,rescan}:{
  busy:boolean;ready:boolean;error:string;confirm:()=>void;cancel:()=>void;rescan:()=>void
}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.showModal()
    return ()=>{dialog.close();document.body.style.overflow=overflow}
  },[])
  return <dialog ref={ref} aria-labelledby="arrival-title" aria-describedby="arrival-description" className={s.dialog}
    onCancel={e=>{e.preventDefault();if(!busy)cancel()}}>
    <div className={s.sky} aria-hidden="true"><Planet size={126}/></div>
    <div className={s.welcome}>
      <span className={s.eyebrow}><MapPin size={16}/>Locație simulată · Demo</span>
      <h2 id="arrival-title">Intrăm în NIBIRU?</h2>
      <p id="arrival-description">Setăm locația ta în NIBIRU pentru vizita de azi, în zona codului scanat. Nu cerem acces la GPS-ul telefonului.</p>
      {error && <p role="alert" className={s.error}>{error}</p>}
      <button className={v.main} disabled={busy||!ready} onClick={confirm}>
        {busy?'Se confirmă…':!ready?'Se încarcă…':'DU-MĂ ÎN NIBIRU'}<ArrowRight size={19}/>
      </button>
      {error && <button className={v.link} disabled={busy} onClick={rescan}>Scanează din nou</button>}
      <button className={v.link} disabled={busy} onClick={cancel}>Nu acum</button>
    </div>
  </dialog>
}

// Only the resampled JPEG leaves the browser. The original, filename and EXIF stay on device.
async function prepare(file:File){
  if(!file.size || file.size>20*1024*1024 || !/^image\/(jpe?g|png|heic|heif|webp)$/i.test(file.type))throw new Error()
  const url=URL.createObjectURL(file)
  try {
    const source=new Image()
    source.src=url
    await source.decode()
    const {naturalWidth:w,naturalHeight:h}=source
    if(Math.min(w,h)<96 || w*h>64000000)throw new Error()
    const scale=Math.min(1,960/Math.max(w,h))
    const canvas=document.createElement('canvas')
    canvas.width=Math.round(w*scale)
    canvas.height=Math.round(h*scale)
    const ctx=canvas.getContext('2d')
    if(!ctx)throw new Error()
    ctx.drawImage(source,0,0,canvas.width,canvas.height)
    const data=canvas.toDataURL('image/jpeg',.82)
    return data.length>800000 ? canvas.toDataURL('image/jpeg',.62) : data
  } finally {URL.revokeObjectURL(url)}
}

type Submit = (action:Action)=>Promise<void>
function Evidence({task,offer,busy,run}: {task:Task;offer:Offer;busy:boolean;run:Submit}) {
  const [value,setValue]=useState('')
  const [reading,setReading]=useState(false)
  const [error,setError]=useState('')
  const photo=task.kind==='photo'
  const locked=busy||reading
  async function pick(file:File){
    setReading(true);setError('');setValue('')
    try {setValue(await prepare(file))}
    catch {setError('Alege o fotografie mai clară, JPG sau PNG, de cel mult 20 MB.')}
    finally{setReading(false)}
  }
  async function send(){
    if(!value.trim()||locked)return
    setError('')
    try{await run({action:'proof',offerId:offer.key,kind:task.kind,value:value.trim()})}
    catch(e){setError(e instanceof Error?e.message:'Încearcă din nou.')}
  }
  return <form className={s.evidence} aria-busy={locked} onSubmit={e=>{e.preventDefault();void send()}}>
    <h3 aria-live="polite" id="challenge">{task.prompt}</h3>
    {photo?<>{task.hint && <p>{task.hint}</p>}
      {value && <img className={s.preview} src={value} alt="Fotografia aleasă pentru verificare"/>}
      <div className={s.files}>
        {[true,false].map(camera=><label key={String(camera)}>
          {camera?<Camera size={19}/>:<Picture size={19}/>}{camera?'Fă o poză':'Din galerie'}
          <input type="file" accept="image/*" capture={camera?'environment':undefined} disabled={locked}
            onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void pick(file)}}/>
        </label>)}
      </div>
      <small>Fără fețe, bonuri sau date personale. La verificare, Cloudflare Workers AI analizează poza. Aplicația nu o salvează.</small>
    </>:<>
      <input className={s.answer} value={value} onChange={e=>{setValue(e.target.value);setError('')}} aria-label="Răspunsul tău"
        aria-describedby="challenge" placeholder="Scrie răspunsul aici" maxLength={100} disabled={busy} autoComplete="off" enterKeyHint="go"/>
      {task.hint && <details><summary><Lightbulb size={17}/> Arată indiciul</summary><p>{task.hint}</p></details>}
    </>}
    {error && <p className={s.error} role="alert">{error}</p>}
    {reading && <p role="status">Pregătim fotografia…</p>}
    {(!photo || value) && <button className={v.main} type="submit" disabled={!value.trim()||locked}>
      <span role="status">{busy?'Se verifică…':photo?'Verifică fotografia':'Verifică răspunsul'}</span><ArrowRight size={19}/>
    </button>}
  </form>
}

export function QuestSteps({offer,point,busy,run,onScan,code}:{
  offer:Offer;point:Station;busy:boolean;run:Submit;onScan:(code:string)=>void;code?:string
}) {
  const tasks=tasksFor(point)
  const index=offer.proofs??0
  const current=tasks[index]
  const labels=[...tasks.map(task=>task.kind==='answer'?'Ghicitoare':'Fotografie'),'Cod final']
  return <div className={s.steps}>
    {tasks.length>0 && <ol className={s.track} aria-label="Pașii opririi">
      {labels.map((label,i)=>{
        const Icon=i<index?Check:tasks[i]?.kind==='answer'?PencilLine:tasks[i]?Camera:ScanLine
        return <li key={label} aria-current={i===index?'step':undefined} data-done={i<index}>
          <Icon size={16} aria-hidden="true"/>{label}
        </li>
      })}
    </ol>}
    {index>0 && <span className={s.confirmed} role="status"><Check size={17}/>{tasks[index-1].kind==='answer'?'Răspuns corect!':'Fotografie verificată!'}</span>}
    {current?<Evidence key={current.kind} task={current} offer={offer} busy={busy} run={run}/>:
      <><h3>{code?'Confirmă codul scanat':point.code?'Scanează codul de la oprire':point.quest==='taste'?'Scanează codul de la casă':'Scanează codul de la operator'}</h3>
        {!code && <p>{point.hint}</p>}
        {code?<button className={v.main} disabled={busy} onClick={()=>onScan(code)}>{busy?'Se verifică…':'Validează codul'}</button>:
          <Scanner busy={busy} onCode={onScan}/>}
      </>}
  </div>
}
