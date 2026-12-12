import { useT, type StringKey } from '../ui/prefs'

// ponytail: ecran provizoriu pentru filele fără capturi (Bilete, Locații, Calendar); înlocuiți când avem capturile
export function Placeholder({ title }: { title: StringKey }) {
  const t = useT()
  return (
    <main style={{ padding: '24px 20px', color: 'var(--text)', fontFamily: 'var(--font)' }}>
      <h1 style={{ margin: '0 0 12px', fontSize: 34, fontWeight: 900 }}>{t(title)}</h1>
      <p style={{ color: 'var(--muted)' }}>{t('soon')}</p>
    </main>
  )
}
