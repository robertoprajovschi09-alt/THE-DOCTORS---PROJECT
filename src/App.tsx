import { lazy, Suspense, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import Home from './home/Home'
import { CatalogContext, useHomeData } from './home/catalog'
import Profile, { ProfilePage } from './profile/Profile'
import { Calendar, Faq, Places } from './sections/Explore'
import { BottomNav } from './shell/BottomNav'
import Tickets from './tickets/Tickets'
import Adventures from './adventures/Adventures'

const Passport = lazy(() => import('./passport/Passport'))
const Quest = lazy(() => import('./passport/Quest'))

export default function App() {
  const { pathname } = useLocation()
  const catalog = useHomeData()
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])

  if (/^\/misiune(?:\/[^/]+)?\/?$/.test(pathname)) {
    return <Suspense fallback={<p role="status">Se deschide misiunea…</p>}>
      <Routes><Route path="/misiune/:code?" element={<Quest />} /></Routes>
    </Suspense>
  }
  if (pathname === '/pasaport') {
    return <Suspense fallback={<p role="status">Se deschide pașaportul…</p>}><Passport /></Suspense>
  }
  return (
    <CatalogContext.Provider value={catalog}>
      <div style={{ paddingBottom: 'calc(72px + env(safe-area-inset-bottom))' }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tickets/:id?" element={<Tickets />} />
          <Route path="/cart" element={<Tickets basket />} />
          <Route path="/map/:id?" element={<Places />} />
          <Route path="/locations/:id?" element={<Places />} />
          <Route path="/adventures" element={<Adventures />} />
          <Route path="/adventures/luno/:code" element={<Adventures />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/faq/:id?" element={<Faq />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:page" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <BottomNav />
      </div>
    </CatalogContext.Provider>
  )
}
