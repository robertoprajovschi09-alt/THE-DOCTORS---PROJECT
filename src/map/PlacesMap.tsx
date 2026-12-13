import { DemoMap } from './DemoMap'
import { activeDemo, scopedKey } from '../demo/session.ts'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowDownUp, ArrowLeft, ArrowUpRight, Bookmark, Check, ChevronRight, Compass, Footprints, List, Map as MapIcon, MapPin, QrCode, Search, X, type LucideIcon } from 'lucide-react'
import { activationPattern, screenLabel } from '../adventures/venue'
import { tasksFor } from '../adventures/challenge'
import { Scanner } from '../adventures/Scanner'
import { RomaniaClock } from '../ui/RomaniaClock'
import { romaniaTime } from '../ui/romaniaTime'
import { hasQr, qrKind, qrKeywords, qrName, type QrKind } from './qrPoints'
import { useCatalog } from '../home/catalog'
import { byId, byStation, type Station } from '../adventures/quests'
import { band, loadPercent } from '../adventures/traffic'
import { usePassport } from '../passport/progress'
import type { Progress } from '../passport/types'
import { GROUPS, PLACES, findPlace, keywords, normalize, stationsFor, type Place, type Group } from './directory'
import { FestivalMap, Wordmark } from './FestivalMap'
import s from './Map.module.css'

const bookmarks = scopedKey('nibiru.map.saved.v1')
const media = window.matchMedia('(min-width: 800px)')
const listen = (onChange:()=>void) => {
  media.addEventListener('change',onChange)
  return ()=>media.removeEventListener('change',onChange)
}
const groupKeys = Object.keys(GROUPS) as Group[]
function loadSaved(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(bookmarks) ?? '[]')
    if (Array.isArray(ids)) return ids.filter(id=>findPlace(id))
  } catch { /* The list can also be used in a private tab. */ }
  return []
}
const tone = (p: Place) => ({'--tone':GROUPS[p.group].color}) as CSSProperties
const hasStep = (progress: Progress | null, st: Station) =>
  progress?.steps.some(step=>step.id===st.quest && step.step===st.step)

function Thumb({ p }: { p:Place }) {
  const img = useCatalog().locations.find(l=>l.id===p.page)?.img
  return img ? <img className={s.thumb} src={img} alt="" loading="lazy"/> :
    <span className={s.thumb} style={tone(p)}><p.Icon size={23}/></span>
}

function ScanPoint({kind,place,progress}:{kind:QrKind;place:Place;progress:Progress|null}) {
  const navigate=useNavigate()
  const [message,setMessage]=useState('')
  const offer=progress?.offer
  const point=byStation(offer?.station??'')
  const here=point?.zone===place.id
  const start=kind==='start'
  const task=!start && here && offer?.accepted ? tasksFor(point)[offer.proofs??0] : undefined
  const canScan=start?!offer:here&&offer?.accepted&&!task
  const instructions=start
    ? offer?'Ai deja o invitație. Verifică misiunea înainte de a porni alta.':'Scanează ecranul de la '+screenLabel(place.id)+' pentru a începe.'
    : here&&offer?.accepted?point.hint:here?'Acceptă invitația înainte de scanare.':
      offer?'Misiunea ta este la '+point?.name+'.':'Scanează aici după ce accepți o misiune pentru această oprire.'
  const scan=(code:string)=>{
    if(activationPattern.test(code.toUpperCase())!==start){
      setMessage(start?'Folosește QR-ul de pornire de pe ecran.':'Folosește codul misiunii acceptate.')
      return
    }
    // A pin never issues a code or grants progress. Use the same validation
    // path as opening a physical QR from the phone's camera.
    navigate('/scan/'+encodeURIComponent(code))
  }
  return <section className={s.scanPoint} data-qr={kind} aria-label={qrName[kind]}>
    <strong><QrCode size={17}/>{qrName[kind]}{here&&offer?.accepted&&!start&&' · până la '+romaniaTime(offer.expires)}</strong>
    <p>{task?'Înainte de codul final, '+(task.kind==='answer'?'rezolvă ghicitoarea.':'verifică fotografia în Quests.'):instructions}</p>
    {task&&<Link to="/adventures">{task.kind==='answer'?'Rezolvă ghicitoarea':'Adaugă fotografia'} <ChevronRight size={15}/></Link>}
    {canScan&&<Scanner startOnly={start} busy={false} onCode={scan}/>}
    {message&&<p role="alert">{message}</p>}
    {!start&&!offer&&!progress?.gate?.active&&<Link to="/map?qr=start">Găsește un QR de pornire <ChevronRight size={14}/></Link>}
  </section>
}

function Details({ place:p, from, progress, qr, onRoute, onSelect, onClose, starred, onStar, retry }: {
  place:Place; from?:Place; qr?:QrKind; progress:Progress|null; onRoute:(id?:string)=>void
  onSelect:(p:Place,from?:string)=>void; onClose:()=>void; starred:boolean; onStar:()=>void; retry?():void
}) {
  const z = progress?.zones.find(v=>v.id===p.id)
  const offer = progress?.offer
  const onTrip = byStation(offer?.station ?? '')?.zone===p.id
  const items = stationsFor(p.id)
  const available = z?.open && (z.free>0 || onTrip)
  const availabilityColor = z && {low:'#1b9661',medium:'#d6a80e',high:'#ee7913',critical:'#c13542',closed:'#6c727f'}[band(z)]
  const source=findPlace(progress?.gate?.zone??null)
  const primary = source && source!==p ? source.id : p.id === 'promenada' ? 'gateWest' : 'promenada'
  const kind=qrKind(p.id,qr,onTrip?p.id:undefined)
  const walking = items[0]?.walk
  return <section className={s.detail} aria-label="Detalii locație" style={tone(p)}>
    <div className={s.detailTop}>
      <Thumb p={p}/>
      <div className={s.summary}>
        <span className={s.kicker}>{GROUPS[p.group].title}</span>
        <h2>{p.title}</h2>
      </div>
      <button className={s.round} aria-pressed={starred} aria-label={starred ? 'Elimină din salvate' : 'Salvează locația'} onClick={onStar}><Bookmark size={19} fill={starred ? 'currentColor':'none'}/></button>
      <button className={s.round} aria-label="Închide detaliile" onClick={onClose}><X size={20}/></button>
    </div>
    {kind&&<ScanPoint key={kind} kind={kind} place={p} progress={progress}/>}
    {!from && !qr && !hasQr(p.id,'start') && <p className={s.info}>{p.info}</p>}
    {z && <div className={s.availability}><i style={{background: availabilityColor}}/>
      <b>{!z.open ? 'Închis' : !available ? 'Fără locuri' : loadPercent(z)+'% ocupat'}</b>
      <span>{z.open && (z.free===1 ? '1 loc liber · ':z.free+' locuri libere · ')}Simulare</span>
    </div>}
    {retry && items.length>0 && <button className={s.retry} onClick={retry}>Disponibilitate necunoscută · Reîncearcă</button>}
    {from ? <div className={s.pathBox}>
      <div className={s.pathRow}>
        <div>
          <label><span>Din</span>
            <select aria-label="Punct de plecare" value={from.id} onChange={e=>onRoute(e.target.value)}>
              {PLACES.filter(v=>v!==p).map(v=><option key={v.id} value={v.id}>{v.title}</option>)}
            </select>
          </label>
          <div><span>La</span><strong>{p.title}</strong></div>
        </div>
        <button className={s.round} onClick={()=>onSelect(from,p.id)} aria-label="Inversează traseul"><ArrowDownUp size={18}/></button>
      </div>
      <div className={s.pathFoot}>
        <span><Footprints size={15}/>{from.id==='promenada' && walking ? '~'+walking+' min · ' : ''}Traseu orientativ</span>
        <button onClick={()=>onRoute()}>Închide traseul</button>
      </div>
    </div> : <div className={s.detailActions}>
      <button className={s.directions} onClick={()=>onRoute(primary)}><Footprints size={18}/>Traseu</button>
      {p.page && <Link to={'/map/'+p.page}>{['arena','beraria'].includes(p.id)? 'Program':'Detalii'}<ArrowUpRight size={17}/></Link>}
    </div>}
    {offer && <Link to="/adventures" className={s.questLink}><Compass size={18}/>{onTrip ? 'Continuă misiunea' : 'Vezi misiunea în curs'}<ChevronRight size={16}/></Link>}
    {!offer && p.id==='promenada' && <Link to="/adventures" className={s.questLink}><Compass size={18}/>Mergi la Quests<ChevronRight size={16}/></Link>}
    {!offer && items.length>0 && <div className={s.missions}>
      {items.map(st=>{
        const mission = byId(st.quest)!
        const done = hasStep(progress,st) || progress?.stamps.some(stamp=>stamp.id===mission.id)
        const disabled = done || (z && !available)
        const text = <><span className={s.questIcon}>{done ? <Check size={18}/> : <Compass size={18}/>}</span>
          <span><b>{mission.title}</b><small>{st.name.split(' · ').at(-1)} · {done ? 'Validat' : st.cost}</small></span>
          {!disabled && <ChevronRight size={18}/>}</>
        return disabled ? <div key={st.id} className={s.questLink}>{text}</div>
          : <Link key={st.id} to={'/adventures?quest='+st.quest+'&spot='+st.id} className={s.questLink}>{text}</Link>
      })}
    </div>}
  </section>
}

type Filter = 'all' | QrKind | 'saved' | Group
const chips: { id:Filter; text:string; Icon?:LucideIcon }[] = [
  {id:'all',text:'Toate'},
  {id:'start',text:'QR start',Icon:QrCode},
  {id:'quest',text:'QR quest',Icon:QrCode},
  ...groupKeys.map(id=>({id,text:GROUPS[id].title,Icon:GROUPS[id].Icon})),
]
export default function PlacesMap() {
  const [params]=useSearchParams()
  if(activeDemo && params.get('gps')==='1')return <DemoMap person={activeDemo}/>
  return <DirectoryMap/>
}

function DirectoryMap() {
  const [params, setParams] = useSearchParams()
  const selected = findPlace(params.get('pin'))
  const start = findPlace(params.get('from'))
  const from = selected && start !== selected ? start : undefined
  const desktop = useSyncExternalStore(listen,()=>media.matches)
  const [list,setList] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setFilter] = useState<Filter>('all')
  const mode=params.get('qr')
  const qr=mode==='start'||mode==='quest'?mode:undefined
  const filter=qr??category
  const [saved, save] = useState(loadSaved)
  const query = normalize(search)
  const input = useRef<HTMLInputElement>(null)
  const { progress, error, refresh } = usePassport()
  const catalog = useCatalog()
  const scroll = useRef<HTMLDivElement>(null)
  const showList = !selected && (desktop || list)
  const activeOffer = progress?.offer
  const target = byStation(activeOffer?.station ?? '')
  const live = error ? null : progress
  useEffect(()=>{
    const timer = window.setInterval(refresh,progress?.room ? 6000 : 20000)
    return ()=>window.clearInterval(timer)
  },[refresh,progress?.room])
  useEffect(()=>{
    if (scroll.current) scroll.current.scrollTop = 0
  },[filter,query,selected])
  const matches = PLACES.filter(p=>{
    if (filter==='saved' && !saved.includes(p.id)) return false
    if (qr && !hasQr(p.id,qr)) return false
    if (groupKeys.includes(filter as Group) && p.group!==filter) return false
    const shows = p.id==='arena' ? catalog.festivals.map(f=>f.name) : p.id==='beraria' ? catalog.beerEvents.map(b=>b.artist) : []
    return !query || (keywords(p)+qrKeywords(p.id)+' '+normalize(shows.join(' '))).includes(query)
  })
  const filtered = !!query || filter!=='all'
  function clearSelection() {
    if (selected) setParams(qr?{qr}:{}, {replace:true})
  }
  function changeFilter(tag:Filter) {
    const isQr=tag==='start'||tag==='quest'
    setFilter(isQr?'all':tag)
    if(selected||qr||isQr)setParams(isQr?{qr:tag}:{},{replace:true})
    if(tag==='all'||isQr)setSearch('')
    if(isQr){input.current?.blur();setList(false)}
  }
  function open(p:Place, origin?:string) {
    input.current?.blur()
    setList(false)
    setParams({pin:p.id,...(qr&&hasQr(p.id,qr)&&{qr}),...(origin && {from:origin})},{replace:!!selected})
  }
  function toggle(p:Place) {
    const ids = saved.includes(p.id) ? saved.filter(s=>s!==p.id) : [...saved,p.id]
    save(ids)
    try { localStorage.setItem(bookmarks,JSON.stringify(ids)) } catch { /* optional */ }
  }
  function cancel() {
    if(selected) clearSelection()
    else if (list) {setList(false);input.current?.blur()}
    else if(filtered) changeFilter('all')
  }
  const browse = <div className={s.browse}>
    <div className={s.searchRow}>
      <div className={s.search}>
        {!desktop && list ? <button aria-label="Înapoi la hartă" onClick={cancel}><ArrowLeft size={20}/></button> : <Search size={20}/>}
        <input ref={input} type="search" placeholder="Caută pe hartă" aria-label="Caută pe hartă" value={search}
          onChange={e=>{setSearch(e.target.value); if(!desktop)setList(true);clearSelection()}}
          onFocus={()=>{if(!desktop)setList(true);clearSelection()}}
          onKeyDown={e=>{if(e.key==='Enter' && matches.length)open(matches[0])}}/>
        {search && <button aria-label="Șterge căutarea" onClick={()=>{setSearch('');input.current?.focus()}}><X size={17}/></button>}
      </div>
      <button aria-pressed={filter==='saved'} aria-label="Locații salvate" className={s.saveBtn}
        onClick={()=>{changeFilter(filter==='saved' ? 'all':'saved');setSearch('')}}><Bookmark size={20} fill={filter==='saved' ? 'currentColor' : 'none'}/></button>
    </div>
    <div className={s.filters} role="group" aria-label="Filtre locații">
      {activeDemo && <Link className={s.chip} style={{background:'#ff94cc'}} to="/map?gps=1"><MapPin size={15}/>GPS demo</Link>}
      {chips.map(({id,text,Icon})=><button key={id} className={s.chip} data-qr={id==='start'||id==='quest'?id:undefined} aria-pressed={filter===id} onClick={e=>{
        changeFilter(id===filter ? 'all':id)
        e.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'})
      }}>{Icon && <Icon size={15} strokeWidth={2.2}/>}{text}</button>)}
    </div>
  </div>
  const count = matches.length
  const listTitle = qr==='start'?'Ecrane de pornire':qr==='quest'?'Locații de quest':filter==='saved' ? 'Locații salvate' : query ? 'Rezultate' : filter==='all' ? 'Toate locațiile' : chips.find(c=>c.id===filter)?.text
  return <main className={s.map} data-list={showList} data-detail={!!selected} data-trip={!!from}
    onKeyDown={e=>{ if(e.key==='Escape')cancel() }}>
    <h1 className={s.sr}>Harta Nibiru</h1>
    <FestivalMap qr={qr} target={activeOffer?.accepted?target?.zone:undefined} places={matches} selected={selected} from={from} filtering={filtered}
      onClear={cancel} onSelect={open} hidden={!desktop && showList}/>
    <div className={s.panel}>
      {desktop && <div className={s.head}>
        <Link to="/" aria-label="Acasă"><Wordmark/></Link>
        <span><MapPin size={13}/> Costinești · <RomaniaClock/></span>
      </div>}
      {(!selected || desktop) && browse}
      {selected && <Details key={selected.id} place={selected} qr={qr} from={from} progress={live} onClose={clearSelection}
        onRoute={origin=>open(selected,origin)} onSelect={open} starred={saved.includes(selected.id)} onStar={()=>toggle(selected)}
        retry={error ? refresh : undefined}/>}
      {showList && <div className={s.directory}>
        <div className={s.bar}>
          <h2>{listTitle}<small>{count}</small></h2>
          {!desktop && <button onClick={()=>{setList(false);input.current?.blur()}}><MapIcon size={16}/>Hartă</button>}
        </div>
        <div className={s.rows} ref={scroll}>
          {matches.map(p=>{
            const loc = catalog.locations.find(l=>l.id===p.page)
            const z = live?.zones.find(v=>v.id===p.id)
            return <button key={p.id} className={s.row} onClick={()=>open(p)}>
              {qr?<span className={s.qrThumb} data-qr={qr}><QrCode size={21}/></span>:<Thumb p={p}/>}
              <span>
                <strong>{p.title}{saved.includes(p.id) && <Bookmark size={13} fill="currentColor"/>}</strong>
                <small>{z && !z.open ? 'Închis' : qr==='start'?qrName.start+' · '+screenLabel(p.id):qr==='quest'?[...new Set(stationsFor(p.id).map(st=>byId(st.quest)?.title))].join(' · '):loc?.sub ?? (p.group==='food' ? stationsFor(p.id).filter(v=>v.quest==='taste').map(a=>a.name.split(' · ')[1]).join(' · ') : GROUPS[p.group].title)}</small>
              </span>
              <ChevronRight size={18}/>
            </button>
          })}
          {!count && <div className={s.empty}>{filter==='saved' && !query ? 'Deschide o locație și apasă pe semnul de carte ca să o păstrezi aici.' : 'Nicio locație găsită.'}<button onClick={()=>changeFilter('all')}>Arată toate locațiile</button></div>}
        </div>
      </div>}
      {!showList && !selected && <div className={s.tray}>
        <button className={s.openList} onClick={()=>setList(true)}><List size={20}/>{listTitle}<b>{count}</b><span>Vezi lista</span></button>
        {!count && <button className={s.noResults} onClick={()=>changeFilter('all')}>{filter==='saved' ? 'Nicio locație salvată' : 'Niciun rezultat'} · Arată tot</button>}
      </div>}
      {!selected && activeOffer?.accepted && target && <button className={s.active} onClick={()=>setParams({qr:'quest',pin:target.zone,from:progress?.gate?.zone??'promenada'})}><Compass size={18}/>Traseul misiunii<ChevronRight size={17}/></button>}
      {desktop && <footer>Plan orientativ · Demo Hackstage</footer>}
    </div>
    {!desktop && !showList && !selected && <div className={s.credit}>Costinești · <RomaniaClock/></div>}
  </main>
}
