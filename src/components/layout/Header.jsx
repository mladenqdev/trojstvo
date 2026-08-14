import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePresence } from "../../context/PresenceContext";
import { useAnalytics } from "../../hooks/useAnalytics";
import { ALLOWED_USERS, displayName } from "../../lib/users";
import NotificationBell from "../notifications/NotificationBell";

export default function Header() {
  const { user, logout } = useAuth();
  const { getOnlineUserNames } = usePresence();
  const { trackEvent } = useAnalytics();
  const navigate = useNavigate();
  const location = useLocation();

  const onlineNames = getOnlineUserNames();

  return (
    <header className="bg-dark-card border-b border-dark-border sticky top-0 z-40">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (location.pathname === '/') {
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                } else {
                  navigate('/')
                }
              }}
              className="flex items-center gap-2"
            >
              <img src="/logo.png" alt="Тројство" className="h-8 w-8" />
              <h1 className="text-xl font-bold text-white">Тројство</h1>
            </button>

            {/* Online status indicators */}
            <div className="hidden sm:flex items-center gap-2 ml-4 pl-4 border-l border-dark-border">
              {ALLOWED_USERS.map((name) => {
                const isOnline = onlineNames.includes(name);
                return (
                  <div
                    key={name}
                    className="flex items-center gap-1.5"
                    title={isOnline ? `${displayName(name)} је онлајн` : `${displayName(name)} је офлајн`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isOnline ? 'bg-green-500' : 'bg-gray-600'
                      }`}
                    />
                    <span
                      className={`text-xs ${
                        isOnline ? 'text-gray-300' : 'text-gray-500'
                      }`}
                    >
                      {displayName(name)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <NotificationBell />

            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-300">
                {displayName(user?.name)}
              </span>
              <button
                onClick={() => { trackEvent('logout'); logout(); }}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Одјави се
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
