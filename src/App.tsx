import { Navigate, Route, Routes } from 'react-router'
import Home from './home/Home'
import Profile, { ProfilePage } from './profile/Profile'
import { Placeholder } from './shell/Placeholder'
import { BottomNav } from './shell/BottomNav'

export default function App() {
  return (
    <div style={{ paddingBottom: 'calc(72px + env(safe-area-inset-bottom))' }}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tickets" element={<Placeholder title="tickets" />} />
        <Route path="/map" element={<Placeholder title="map" />} />
        <Route path="/calendar" element={<Placeholder title="calendar" />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:page" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </div>
  )
}
