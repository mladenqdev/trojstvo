import { useState, useCallback } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { sr } from 'date-fns/locale'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useSupabaseSubscription } from '../../hooks/useSupabaseSubscription'
import ChatReactionBar from './ChatReactionBar'

export default function ChatMessage({ message, isOwn }) {
  const { user } = useAuth()
  const { addToast } = useToast()
  const [isHovered, setIsHovered] = useState(false)
  const [reactions, setReactions] = useState(message.reactions || [])
  const [showPicker, setShowPicker] = useState(false)

  // Subscribe to real-time reaction updates
  const handleReactionChange = useCallback((payload) => {
    if (payload.eventType === 'DELETE') {
      setReactions(prev => prev.filter(r => r.id !== payload.old.id))
      return
    }

    // Filter for this message's reactions
    if (payload.new?.message_id !== message.id) return

    if (payload.eventType === 'INSERT') {
      setReactions(prev => {
        if (prev.some(r => r.id === payload.new.id)) return prev
        return [...prev, payload.new]
      })
    }
  }, [message.id])

  useSupabaseSubscription(`chat-reactions-${message.id}`, {
    table: 'chat_reactions',
    onChange: handleReactionChange,
  }, [handleReactionChange])

  // Simple toggle - matches working ReactionBar pattern
  const toggleReaction = async (emoji) => {
    if (!user) return

    const existingReaction = reactions.find(
      r => r.emoji === emoji && r.user_id === user.id
    )

    if (existingReaction) {
      // Remove reaction (optimistic update)
      setReactions(prev => prev.filter(r => r.id !== existingReaction.id))

      const { error } = await supabase
        .from('chat_reactions')
        .delete()
        .eq('id', existingReaction.id)

      if (error) {
        console.error('Delete error:', error)
        // Rollback on error
        setReactions(prev => [...prev, existingReaction])
        addToast('Greška pri uklanjanju reakcije', 'error')
      }
    } else {
      // Add reaction (optimistic update)
      const tempId = `temp-${Date.now()}`
      const optimisticReaction = {
        id: tempId,
        message_id: message.id,
        user_id: user.id,
        emoji,
      }
      setReactions(prev => [...prev, optimisticReaction])

      const { data, error } = await supabase
        .from('chat_reactions')
        .insert({
          message_id: message.id,
          user_id: user.id,
          emoji,
        })
        .select()
        .single()

      if (error) {
        console.error('Insert error:', error)
        // Rollback on error
        setReactions(prev => prev.filter(r => r.id !== tempId))
        addToast('Greška pri dodavanju reakcije', 'error')
      } else if (data) {
        // Replace temp with real data
        setReactions(prev => {
          const filtered = prev.filter(r => r.id !== tempId)
          if (filtered.some(r => r.id === data.id)) return filtered
          return [...filtered, data]
        })
      }
    }
  }

  const hasReactions = reactions.length > 0

  return (
    <div
      className={`group flex items-end gap-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => !showPicker && setIsHovered(false)}
    >
      <div
        className={`max-w-[80%] px-3 py-2 rounded-lg ${
          isOwn
            ? 'bg-gray-700 text-white'
            : 'bg-dark-hover text-gray-100'
        }`}
      >
        {!isOwn && (
          <p className="text-xs font-medium text-gray-400 mb-1 capitalize">
            {message.user?.name}
          </p>
        )}
        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        <div className={`flex items-center gap-2 mt-1 ${isOwn ? 'justify-end' : ''}`}>
          <span className={`text-xs ${isOwn ? 'text-white/60' : 'text-gray-500'}`}>
            {formatDistanceToNow(new Date(message.created_at), {
              addSuffix: true,
              locale: sr,
            })}
          </span>
        </div>
        {/* Show reactions inside bubble if any */}
        {hasReactions && (
          <ChatReactionBar
            reactions={reactions}
            onToggleReaction={toggleReaction}
            showButton={false}
            isOwn={isOwn}
          />
        )}
      </div>

      {/* Reaction button outside bubble - keep mounted while picker is open */}
      {(isHovered || hasReactions || showPicker) && (
        <ChatReactionBar
          reactions={reactions}
          onToggleReaction={toggleReaction}
          showButton={isHovered || showPicker}
          hideReactions
          isOwn={isOwn}
          showPicker={showPicker}
          setShowPicker={setShowPicker}
        />
      )}
    </div>
  )
}
