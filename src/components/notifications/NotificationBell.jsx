import { useState, useRef, useEffect } from 'react'
import { useNotifications } from '../../context/NotificationContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useAnalytics } from '../../hooks/useAnalytics'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { formatRelativeTime } from '../../lib/format'
import { displayName } from '../../lib/users'
import { isPushSupported, pushPermission, getExistingSubscription, enablePush } from '../../lib/push'

export default function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const { user } = useAuth()
  const { addToast } = useToast()
  const { trackEvent } = useAnalytics()
  const [isOpen, setIsOpen] = useState(false)
  // 'hidden' (podrzano i vec ukljuceno, ili nepodrzano) | 'available' | 'denied'
  const [pushStatus, setPushStatus] = useState('hidden')
  const dropdownRef = useRef(null)
  const navigate = useNavigate()

  // Prikazi ponudu za push samo dok ovaj browser nije pretplacen
  useEffect(() => {
    if (!isPushSupported()) return
    if (pushPermission() === 'denied') {
      setPushStatus('denied')
      return
    }
    getExistingSubscription()
      .then((sub) => setPushStatus(sub ? 'hidden' : 'available'))
      .catch(() => {})
  }, [])

  const handleEnablePush = async () => {
    try {
      await enablePush(user.id)
      trackEvent('push_enable')
      addToast('Пуш нотификације су укључене', 'success')
      setPushStatus('hidden')
    } catch (err) {
      if (pushPermission() === 'denied') {
        setPushStatus('denied')
      }
      addToast(err.message || 'Грешка при укључивању нотификација', 'error')
    }
  }

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNotificationClick = async (notification) => {
    trackEvent('notification_click', { notification_type: notification.type })
    await markAsRead(notification.id)

    // Navigate based on notification type
    switch (notification.type) {
      case 'new_post':
      case 'mention':
        navigate(`/?post=${notification.reference_id}`)
        break
      case 'comment':
        if (notification.reference_type === 'post') {
          navigate(`/?post=${notification.reference_id}&comments=open`)
        } else {
          navigate('/rankings?scroll=discussion')
        }
        break
      case 'reaction': {
        // reference_id is a comment ID — need to find its post_id
        const { data: comment } = await supabase
          .from('comments')
          .select('post_id')
          .eq('id', notification.reference_id)
          .single()
        if (comment) {
          navigate(`/?post=${comment.post_id}&comments=open`)
        }
        break
      }
      case 'chat_mention':
        // Open chat popup - would need global state
        break
    }

    setIsOpen(false)
  }

  const getNotificationText = (notification) => {
    const name = displayName(notification.from_user?.name) || 'Неко'

    switch (notification.type) {
      case 'new_post':
        return `${name} је објавио/ла нову објаву`
      case 'comment':
        return notification.reference_type === 'post'
          ? `${name} је коментарисао твоју објаву`
          : `${name} је оставио коментар на вечној листи`
      case 'reaction':
        return `${name} је реаговао на твој коментар`
      case 'mention':
        return `${name} те је поменуо/ла`
      case 'chat_mention':
        return `${name} те је поменуо/ла у чету`
      default:
        return 'Нова нотификација'
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-400 hover:text-white transition-colors"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-5 h-5 bg-accent-danger
                       rounded-full text-xs text-white flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 sm:w-80
                      bg-dark-card border border-dark-border rounded-lg shadow-xl overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-dark-border">
            <span className="font-semibold text-white">Нотификације</span>
            {unreadCount > 0 && (
              <button
                onClick={() => {
                  trackEvent('notification_mark_all_read', { count: unreadCount })
                  markAllAsRead()
                }}
                className="text-xs text-gray-400 hover:text-white"
              >
                Означи све као прочитано
              </button>
            )}
          </div>

          {pushStatus === 'available' && (
            <button
              onClick={handleEnablePush}
              className="w-full px-4 py-2.5 flex items-center gap-2 text-sm text-white
                       bg-dark-hover hover:bg-dark-border transition-colors
                       border-b border-dark-border text-left"
            >
              <svg className="w-4 h-4 text-accent-success flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              Укључи пуш нотификације на овом уређају
            </button>
          )}
          {pushStatus === 'denied' && (
            <p className="px-4 py-2.5 text-xs text-gray-500 border-b border-dark-border">
              Пуш нотификације су блокиране у подешавањима браузера за овај сајт.
            </p>
          )}

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-400">
                Нема нотификација
              </div>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`w-full px-4 py-3 text-left hover:bg-dark-hover transition-colors
                            border-b border-dark-border last:border-b-0
                            ${!notification.read ? 'bg-gray-800' : ''}`}
                >
                  <p className="text-sm text-gray-200">
                    {getNotificationText(notification)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {formatRelativeTime(notification.created_at)}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
