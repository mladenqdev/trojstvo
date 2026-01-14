import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import ChatMessage from '../chat/ChatMessage'
import ChatInput from '../chat/ChatInput'

export default function ChatPopup() {
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [typingUsers, setTypingUsers] = useState({})
  const messagesEndRef = useRef(null)
  const lastReadRef = useRef(null)
  const typingChannelRef = useRef(null)
  const chatWindowRef = useRef(null)
  const chatButtonRef = useRef(null)

  // Fetch messages
  useEffect(() => {
    if (!isOpen) return

    const fetchMessages = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('chat_messages')
        .select(`
          *,
          user:users(name, avatar_url),
          reactions:chat_reactions(id, emoji, user_id)
        `)
        .order('created_at', { ascending: true })
        .limit(100)

      if (!error) {
        setMessages(data || [])
        setUnreadCount(0)
        lastReadRef.current = new Date().toISOString()
      }
      setLoading(false)
    }

    fetchMessages()
  }, [isOpen])

  // Subscribe to new messages
  useEffect(() => {
    const channel = supabase
      .channel('chat')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        },
        async (payload) => {
          // Fetch the complete message with user info
          const { data } = await supabase
            .from('chat_messages')
            .select(`
              *,
              user:users(name, avatar_url),
              reactions:chat_reactions(id, emoji, user_id)
            `)
            .eq('id', payload.new.id)
            .single()

          if (data) {
            setMessages(prev => [...prev, data])

            // Increment unread if chat is closed and not our message
            if (!isOpen && data.user_id !== user?.id) {
              setUnreadCount(prev => prev + 1)
            }
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isOpen, user?.id])

  // Subscribe to typing indicators
  useEffect(() => {
    if (!user) return

    const channel = supabase.channel('typing-indicators', {
      config: { broadcast: { self: false } }
    })

    channel
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId !== user.id) {
          setTypingUsers(prev => ({
            ...prev,
            [payload.userId]: { name: payload.userName, timestamp: Date.now() }
          }))
        }
      })
      .on('broadcast', { event: 'stopped_typing' }, ({ payload }) => {
        setTypingUsers(prev => {
          const updated = { ...prev }
          delete updated[payload.userId]
          return updated
        })
      })
      .subscribe()

    typingChannelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user])

  // Clean up stale typing indicators (in case stopped_typing wasn't received)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now()
      setTypingUsers(prev => {
        const updated = { ...prev }
        Object.keys(updated).forEach(userId => {
          if (now - updated[userId].timestamp > 3000) {
            delete updated[userId]
          }
        })
        return updated
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  // Scroll to bottom on new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isOpen])

  // Close chat on outside click
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e) => {
      if (
        chatWindowRef.current && 
        !chatWindowRef.current.contains(e.target) &&
        chatButtonRef.current &&
        !chatButtonRef.current.contains(e.target)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const handleSend = async (content) => {
    if (!content.trim() || !user) return

    const { error } = await supabase.from('chat_messages').insert({
      user_id: user.id,
      content: content.trim(),
    })

    if (error) return
  }

  const handleTypingStart = () => {
    typingChannelRef.current?.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: user.id, userName: user.name }
    })
  }

  const handleTypingStop = () => {
    typingChannelRef.current?.send({
      type: 'broadcast',
      event: 'stopped_typing',
      payload: { userId: user.id }
    })
  }

  // Get typing users names
  const typingNames = Object.values(typingUsers).map(u => u.name)

  return (
    <>
      {/* Chat button */}
      <button
        ref={chatButtonRef}
        onClick={() => {
          setIsOpen(!isOpen)
          if (!isOpen) setUnreadCount(0)
        }}
        className="fixed bottom-6 right-6 w-14 h-14 bg-dark-card hover:bg-dark-hover border border-dark-border
                 rounded-full shadow-lg flex items-center justify-center transition-colors z-50"
      >
        {isOpen ? (
          <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <>
            <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent-danger
                           rounded-full text-xs text-white flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </>
        )}
      </button>

      {/* Chat window */}
      {isOpen && (
        <div
          ref={chatWindowRef}
          className="fixed bottom-24 right-4 left-4 sm:left-auto sm:right-6 sm:w-[30rem] h-[70vh] sm:h-[70vh] sm:max-h-[40rem] bg-dark-card
                      border border-dark-border rounded-lg shadow-xl flex flex-col z-50">
          <div className="px-3 py-2 border-b border-dark-border">
            <h3 className="font-semibold text-white">Chat</h3>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {loading ? (
              <div className="text-center text-gray-400 py-4">Učitavanje...</div>
            ) : messages.length === 0 ? (
              <div className="text-center text-gray-400 py-4">
                Nema poruka. Budi prvi!
              </div>
            ) : (
              messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  isOwn={message.user_id === user?.id}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Typing indicator */}
          {typingNames.length > 0 && (
            <div className="px-3 py-1.5 text-xs text-gray-400 italic border-t border-dark-border">
              {typingNames.length === 1
                ? `${typingNames[0]} kuca...`
                : `${typingNames.join(', ')} kucaju...`}
            </div>
          )}

          <ChatInput
            onSend={handleSend}
            onTypingStart={handleTypingStart}
            onTypingStop={handleTypingStop}
          />
        </div>
      )}
    </>
  )
}
