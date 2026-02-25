import { createContext, useContext, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import {
  startSession,
  endSession,
  resumeOrNewSession,
  trackEvent,
  flushEvents,
  cleanup,
} from '../lib/analytics'

const AnalyticsContext = createContext({})

export function AnalyticsProvider({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  const prevPathRef = useRef(null)
  const sessionActiveRef = useRef(false)

  // Start/end session based on auth
  useEffect(() => {
    if (!user) {
      if (sessionActiveRef.current) {
        endSession()
        sessionActiveRef.current = false
      }
      return
    }

    startSession(user.id).then(() => {
      sessionActiveRef.current = true
    })

    // Visibility change — pause/resume session
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushEvents()
        endSession()
        sessionActiveRef.current = false
      } else if (document.visibilityState === 'visible' && user) {
        resumeOrNewSession().then(() => {
          sessionActiveRef.current = true
        })
      }
    }

    // Before unload — flush and end
    const handleBeforeUnload = () => {
      flushEvents()
      endSession()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      cleanup()
      sessionActiveRef.current = false
    }
  }, [user])

  // Auto track page views on route change
  useEffect(() => {
    if (!user) return

    const currentPath = location.pathname
    if (currentPath !== prevPathRef.current && currentPath !== '/analytics') {
      prevPathRef.current = currentPath
      trackEvent('page_view', { page: currentPath })
    }
  }, [location.pathname, user])

  return (
    <AnalyticsContext.Provider value={{ trackEvent }}>
      {children}
    </AnalyticsContext.Provider>
  )
}

export function useAnalyticsContext() {
  return useContext(AnalyticsContext)
}
