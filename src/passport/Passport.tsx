import { Link } from 'react-router'
import booklet from '../../mockups/pasaport-nibiru.html?raw'
import { IcChevronLeft } from '../ui/icons'
import { useT } from '../ui/prefs'
import s from './Passport.module.css'

export default function Passport() {
  const t = useT()

  return (
    <main className={s.page}>
      <header className={s.header}>
        <Link className={s.back} to="/profile">
          <IcChevronLeft size={20} />
          {t('profile')}
        </Link>
      </header>
      <iframe
        className={s.book}
        title="Pașaportul tău Nibiru · Demo"
        lang="ro"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={booklet}
      />
    </main>
  )
}
