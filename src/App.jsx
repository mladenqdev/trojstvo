import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Header from './components/layout/Header'
import Navigation from './components/layout/Navigation'
import ChatPopup from './components/layout/ChatPopup'
import MobilePresenceBar from './components/layout/MobilePresenceBar'
import HomePage from './pages/HomePage'
import FavoritesPage from './pages/FavoritesPage'
import RankingsPage from './pages/RankingsPage'
import GalleryPage from './pages/GalleryPage'
import LoginPage from './pages/LoginPage'
import AnalyticsPage from './pages/AnalyticsPage'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-400">Учитавање...</div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <Navigation />
      <main className="flex-1 container mx-auto px-4 py-6 pb-14 sm:pb-6 max-w-4xl">
        <Outlet />
      </main>
      <ChatPopup />
      <MobilePresenceBar />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<HomePage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/rankings" element={<RankingsPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
