import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const PresenceContext = createContext({})

export function PresenceProvider({ children }) {
  const { user } = useAuth()
  const [onlineUsers, setOnlineUsers] = useState({})

  useEffect(() => {
    if (!user) return

    const channel = supabase.channel('online-users', {
      config: { presence: { key: user.id } }
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const online = {}
        Object.keys(state).forEach(userId => {
          if (state[userId]?.[0]) {
            online[userId] = state[userId][0]
          }
        })
        setOnlineUsers(online)
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        if (newPresences?.[0]) {
          setOnlineUsers(prev => ({
            ...prev,
            [key]: newPresences[0]
          }))
        }
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        setOnlineUsers(prev => {
          const updated = { ...prev }
          delete updated[key]
          return updated
        })
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            name: user.name,
            online_at: new Date().toISOString()
          })
        }
      })

    return () => {
      channel.untrack()
      supabase.removeChannel(channel)
    }
  }, [user])

  const isUserOnline = (userId) => {
    return !!onlineUsers[userId]
  }

  const getOnlineUserIds = () => {
    return Object.keys(onlineUsers)
  }

  const getOnlineUserNames = () => {
    return Object.values(onlineUsers).map(u => u.name)
  }

  return (
    <PresenceContext.Provider value={{ onlineUsers, isUserOnline, getOnlineUserIds, getOnlineUserNames }}>
      {children}
    </PresenceContext.Provider>
  )
}

export function usePresence() {
  return useContext(PresenceContext)
}
