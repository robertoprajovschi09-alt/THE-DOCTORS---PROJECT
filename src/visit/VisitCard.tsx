import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowUpRight, ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { Planet } from '../demo/Profiles'
import { activeDemo } from '../demo/session'
import { Now } from './Now'
import { GROUPS, useVisit } from './profile'
import s from './Welcome.module.css'

export function VisitCard() {
  const visit = useVisit()
  const { state } = useLocation()
  const [later, setLater] = useState(() => {
    try { return sessionStorage.getItem('nibiru.visit.later') === '1' } catch { return false }
  })
  if (visit || activeDemo) return <>
    {state?.temporaryVisit && <p role="status" className={s.temporary}>Browserul nu a permis salvarea. Preferințele rămân până la reîncărcare.</p>}
    <Now />
  </>
  if (later) return null
  return <section className={s.invite}>
    <Link to="/start">
      <strong>NIBIRU pe gustul tău</strong>
      <small>3 întrebări pentru prima misiune</small>
      <span>Personalizează <ArrowUpRight size={17} /></span>
      <Planet kind="prieteni" />
    </Link>
    <button aria-label="Mai târziu" onClick={() => {
      try { sessionStorage.setItem('nibiru.visit.later', '1') } catch { /* Optional */ }
      setLater(true)
    }}><X size={17}/></button>
  </section>
}

export function VisitLink() {
  const visit = useVisit()
  return <Link className={s.visitLink} to="/start"><SlidersHorizontal size={20} />
    {visit ? 'Vizita mea · ' + GROUPS[visit.group] + ' (' + visit.size + ')' : 'Personalizează vizita'}
    <ChevronRight size={18} />
  </Link>
}
