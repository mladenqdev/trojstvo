import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useSupabaseSubscription } from '../hooks/useSupabaseSubscription'
import { useAuth } from './AuthContext'

const NotificationContext = createContext(null)

const NOTIFICATION_SELECT = `
  *,
  from_user:users!notifications_from_user_id_fkey(name, avatar_url)
`

export function NotificationProvider({ children }) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return

    const { data, error } = await supabase
      .from('notifications')
      .select(NOTIFICATION_SELECT)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) return

    setNotifications(data || [])
    setUnreadCount(data?.filter(n => !n.read).length || 0)
  }, [user])

  // Fetch on login, clear on logout
  useEffect(() => {
    if (!user) {
      setNotifications([])
      setUnreadCount(0)
      return
    }

    fetchNotifications()
  }, [user, fetchNotifications])

  // Subscribe to new notifications
  useSupabaseSubscription('notifications', {
    table: 'notifications',
    event: 'INSERT',
    filter: `user_id=eq.${user?.id}`,
    enabled: !!user,
    onInsert: async (row) => {
      // Fetch the complete notification with user info
      const { data } = await supabase
        .from('notifications')
        .select(NOTIFICATION_SELECT)
        .eq('id', row.id)
        .single()

      if (data) {
        setNotifications(prev => [data, ...prev])
        setUnreadCount(prev => prev + 1)
      }
    },
  }, [user?.id])

  const markAsRead = async (notificationId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId)

    if (!error) {
      setNotifications(prev =>
        prev.map(n => (n.id === notificationId ? { ...n, read: true } : n))
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    }
  }

  const markAllAsRead = async () => {
    if (!user) return

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false)

    if (!error) {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      setUnreadCount(0)
    }
  }

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refetch: fetchNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}
