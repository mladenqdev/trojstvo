import { useState, useRef, useEffect, useCallback } from 'react'
import EmojiPicker from 'emoji-picker-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useSupabaseSubscription } from '../../hooks/useSupabaseSubscription'

export default function ReactionBar({ comment }) {
  const { user } = useAuth()
  const { addToast } = useToast()
  const [showPicker, setShowPicker] = useState(false)
  const [reactions, setReactions] = useState(comment.reactions || [])
  const emojiPickerRef = useRef(null)

  // Subscribe to real-time reaction updates
  const handleReactionChange = useCallback((payload) => {
    if (payload.eventType === 'DELETE') {
      setReactions(prev => prev.filter(r => r.id !== payload.old.id))
      return
    }

    // Filter for this comment's reactions
    if (payload.new?.comment_id !== comment.id) return

    if (payload.eventType === 'INSERT') {
      setReactions(prev => {
        if (prev.some(r => r.id === payload.new.id)) return prev
        return [...prev, payload.new]
      })
    }
  }, [comment.id])

  useSupabaseSubscription(`reactions-${comment.id}`, {
    table: 'reactions',
    onChange: handleReactionChange,
  }, [handleReactionChange])

  // Close emoji picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target)) {
        setShowPicker(false)
      }
    }

    if (showPicker) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showPicker])

  // Group reactions by emoji
  const groupedReactions = reactions.reduce((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = []
    }
    acc[reaction.emoji].push(reaction.user_id)
    return acc
  }, {})

  const toggleReaction = async (emoji) => {
    const existingReaction = reactions.find(
      r => r.emoji === emoji && r.user_id === user.id
    )

    if (existingReaction) {
      // Remove reaction (optimistic update)
      setReactions(prev => prev.filter(r => r.id !== existingReaction.id))
      const { error } = await supabase.from('reactions').delete().eq('id', existingReaction.id)
      if (error) {
        // Rollback on error
        setReactions(prev => [...prev, existingReaction])
        addToast('Greška pri uklanjanju reakcije', 'error')
      }
    } else {
      // Add reaction (optimistic update)
      const tempId = `temp-${Date.now()}`
      const optimisticReaction = {
        id: tempId,
        comment_id: comment.id,
        user_id: user.id,
        emoji,
      }
      setReactions(prev => [...prev, optimisticReaction])

      const { data, error } = await supabase
        .from('reactions')
        .insert({
          comment_id: comment.id,
          user_id: user.id,
          emoji,
        })
        .select()
        .single()

      if (error) {
        // Rollback on error
        setReactions(prev => prev.filter(r => r.id !== tempId))
        addToast('Greška pri dodavanju reakcije', 'error')
      } else if (data) {
        // Replace temp with real data (handle race condition with realtime)
        setReactions(prev => {
          const filtered = prev.filter(r => r.id !== tempId)
          if (filtered.some(r => r.id === data.id)) return filtered
          return [...filtered, data]
        })

        // Create notification if reacting to someone else's comment
        if (comment.user_id !== user.id) {
          await supabase.from('notifications').insert({
            user_id: comment.user_id,
            type: 'reaction',
            reference_id: comment.id,
            reference_type: 'comment',
            from_user_id: user.id,
          })
        }
      }
    }
  }

  const handleEmojiClick = (emojiData) => {
    toggleReaction(emojiData.emoji)
    setShowPicker(false)
  }

  const hasReactions = Object.keys(groupedReactions).length > 0

  return (
    <>
      {/* Add reaction button - inline with comment text */}
      <span className="relative inline-block align-middle ml-1">
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="p-0.5 text-gray-500 hover:text-gray-300 transition-colors align-middle"
          title="Dodaj reakciju"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>

        {/* Emoji picker - positioned above button */}
        {showPicker && (
          <div
            ref={emojiPickerRef}
            className="fixed left-2 right-2 bottom-20 sm:absolute sm:left-0 sm:right-auto sm:bottom-full sm:mb-1 z-50"
          >
            <EmojiPicker
              onEmojiClick={handleEmojiClick}
              theme="dark"
              width="100%"
              height={300}
              skinTonesDisabled
              previewConfig={{ showPreview: false }}
            />
          </div>
        )}
      </span>

      {/* Existing reactions - only show if there are any */}
      {hasReactions && (
        <div className="flex items-center gap-1 mt-1">
          {Object.entries(groupedReactions).map(([emoji, userIds]) => (
            <button
              key={emoji}
              onClick={() => toggleReaction(emoji)}
              className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 transition-colors
                        ${userIds.includes(user.id)
                          ? 'bg-gray-600 text-white'
                          : 'bg-dark-border text-gray-400 hover:bg-dark-hover'
                        }`}
            >
              <span>{emoji}</span>
              <span>{userIds.length}</span>
            </button>
          ))}
        </div>
      )}
    </>
  )
}
