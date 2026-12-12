import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { activeDemo, readAnswers, scopedKey } from '../demo/session'
import { pickSponsored, track, useCampaigns } from './adsData'
import { SponsoredCard } from './SponsoredCard'

// Mâncarea din pașaport (etichetele din aplicație) → publicul din NIBIRU Ads.
const FOOD: Record<string, string> = {
  Pizza: 'pizza', 'Pizza & paste': 'pizza', Burgeri: 'burger', 'Street food': 'street',
  'Fructe de mare': 'seafood', Vegetarian: 'veggie', Deserturi: 'sweet',
}
export const ADS_DEMO = 'nibiru.adsDemo'

function passportFoods(): string[] {
  try {
    const answers = activeDemo ? readAnswers(activeDemo) : JSON.parse(localStorage.getItem(scopedKey('nibiru.passport.answers.v1')) ?? 'null')
    const list: unknown = answers?.mancare
    return Array.isArray(list) ? list.map(v => FOOD[String(v)]).filter(Boolean) : []
  } catch {
    return []
  }
}

/** Recomandarea plătită prin NIBIRU Ads, afișată în planul vizitatorului. Fiecare afișare și adăugare ajunge în portal. */
export function PlannerSponsored() {
  const campaigns = useCampaigns()
  const [demo] = useState(() => sessionStorage.getItem(ADS_DEMO) === '1')
  const [pick] = useState(() => {
    const foods = passportFoods()
    return pickSponsored(campaigns, foods.length ? foods : demo ? ['pizza'] : [])
  })
  const [added, setAdded] = useState(false)
  const seen = useRef(false)
  useEffect(() => {
    if (pick && !seen.current) { seen.current = true; track(pick.campaign.id, 'impressions', pick.matched) }
  }, [pick])
  if (!pick) return null
  return (
    <div style={{ marginTop: 16 }}>
      <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Recomandat pentru tine</p>
      <SponsoredCard campaign={pick.campaign} matched={pick.matched} added={added} onAdd={() => { setAdded(true); track(pick.campaign.id, 'plans', pick.matched) }} />
      {demo && <Link to="/ads" style={{ display: 'block', marginTop: 10, color: 'var(--pink-text, var(--pink))', fontSize: 13, fontWeight: 800, textAlign: 'center', textDecoration: 'none' }}>Vezi afișarea în NIBIRU Ads →</Link>}
    </div>
  )
}
