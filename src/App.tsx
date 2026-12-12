import { lazy, Suspense, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { PlannerPage, PlanMapPage } from './planner/Planner'
import Profiles from './demo/Profiles'
import Home from './home/Home'
import { CatalogContext, useHomeData } from './home/catalog'
import Profile, { ProfilePage } from './profile/Profile'
import { Calendar, Faq, Places } from './sections/Explore'
import { BottomNav } from './shell/BottomNav'
import Tickets from './tickets/Tickets'

const Welcome = lazy(() => import('./visit/Welcome'))
const PlacesMap = lazy(() => import('./map/PlacesMap'))
const Adventures = lazy(() => import('./adventures/Adventures'))
const Operator = lazy(() => import('./operator/Operator'))
const Shop = lazy(() => import('./shop/Shop'))

const Passport = lazy(() => import('./passport/Passport'))
const Quest = lazy(() => import('./passport/Quest'))
const AdsPortal = lazy(() => import('./ads/AdsPortal'))

export default function App() {
  const { pathname } = useLocation()
  const catalog = useHomeData()
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])

  if (pathname === '/start' || pathname === '/start/') {
    return <Suspense fallback={<p role="status">Se deschide vizita…</p>}><Welcome /></Suspense>
  }
  if (/^\/misiune(?:\/[^/]+)?\/?$/.test(pathname)) {
    return <Suspense fallback={<p role="status">Se deschide misiunea…</p>}>
      <Routes><Route path="/misiune/:code?" element={<Quest />} /></Routes>
    </Suspense>
  }
  if (/^\/(operator|afise)\/?$/.test(pathname)) {
    return <Suspense fallback={<p role="status">Se deschide panoul…</p>}><Operator /></Suspense>
  }
  // NIBIRU Ads: portalul pentru restaurante, pe tot ecranul, fără bara de jos a vizitatorilor.
  if (pathname === '/ads') {
    return <Suspense fallback={<p role="status">Se deschide NIBIRU Ads…</p>}><AdsPortal /></Suspense>
  }
  if (pathname === '/pasaport') {
    return <Suspense fallback={<p role="status">Se deschide pașaportul…</p>}><Passport /></Suspense>
  }
  return (
    <CatalogContext.Provider value={catalog}>
      <div style={{ paddingBottom: 'calc(72px + env(safe-area-inset-bottom))' }}>
        <Suspense fallback={<p role="status">Se încarcă…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tickets/:id?" element={<Tickets />} />
          <Route path="/cart" element={<Tickets basket />} />
          <Route path="/map" element={<PlacesMap />} />
          <Route path="/map/plan" element={<PlanMapPage />} />
          <Route path="/map/:id" element={<Places />} />
          <Route path="/locations" element={<Navigate to="/map" replace />} />
          <Route path="/locations/:id" element={<Places />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/scan/:code" element={<Adventures />} />
          <Route path="/room/:room" element={<Adventures />} />
          <Route path="/adventures" element={<Adventures />} />
          <Route path="/adventures/luno/:code" element={<Adventures />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/faq/:id?" element={<Faq />} />
          <Route path="/demo" element={<Profiles />} />
          <Route path="/plan" element={<PlannerPage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:page" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        <BottomNav />
      </div>
    </CatalogContext.Provider>
  )
}
