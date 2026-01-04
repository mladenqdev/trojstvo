import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import NotificationBell from '../notifications/NotificationBell'

export default function Header() {
  const { user, logout, isAdmin } = useAuth()

  return (
    <header className="bg-dark-card border-b border-dark-border sticky top-0 z-40">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.png" alt="Trojstvo" className="h-8 w-8" />
              <h1 className="text-xl font-bold text-white">Trojstvo</h1>
            </Link>
            {isAdmin && (
              <span className="px-2 py-0.5 text-xs bg-gray-700 text-gray-300 rounded">
                Admin
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <NotificationBell />

            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-300 capitalize">{user?.name}</span>
              <button
                onClick={logout}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Odjavi se
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
