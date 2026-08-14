import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useSupabaseSubscription } from './useSupabaseSubscription'

/**
 * Shared emoji reaction state (comments and chat messages)
 * Keeps a local list of reactions, syncs it over realtime and toggles
 * the current user's reaction with an optimistic update + rollback.
 *
 * @param {Object} config
 * @param {string} config.table - Reactions table ('reactions', 'chat_reactions')
 * @param {string} config.targetColumn - Foreign key column ('comment_id', 'message_id')
 * @param {string} config.targetId - Id of the comment/message being reacted to
 * @param {Array} [config.initialReactions] - Reactions already loaded with the parent row
 * @param {string} [config.channelName] - Realtime channel name (defaults to `${table}-${targetId}`)
 * @param {Function} [config.onAdded] - Called with the inserted reaction after a successful add
 * @returns {{ reactions: Array, toggleReaction: Function }}
 */
export function useReactions({
  table,
  targetColumn,
  targetId,
  initialReactions,
  channelName,
  onAdded,
}) {
  const { user } = useAuth()
  const { addToast } = useToast()
  const [reactions, setReactions] = useState(initialReactions || [])

  // Subscribe to real-time reaction updates
  const handleReactionChange = useCallback((payload) => {
    if (payload.eventType === 'DELETE') {
      setReactions(prev => prev.filter(r => r.id !== payload.old.id))
      return
    }

    // Filter for this comment's/message's reactions
    if (payload.new?.[targetColumn] !== targetId) return

    if (payload.eventType === 'INSERT') {
      setReactions(prev => {
        if (prev.some(r => r.id === payload.new.id)) return prev
        return [...prev, payload.new]
      })
    }
  }, [targetColumn, targetId])

  useSupabaseSubscription(channelName || `${table}-${targetId}`, {
    table,
    onChange: handleReactionChange,
  }, [handleReactionChange])

  const toggleReaction = async (emoji) => {
    if (!user) return

    const existingReaction = reactions.find(
      r => r.emoji === emoji && r.user_id === user.id
    )

    if (existingReaction) {
      // Remove reaction (optimistic update)
      setReactions(prev => prev.filter(r => r.id !== existingReaction.id))

      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', existingReaction.id)

      if (error) {
        // Rollback on error
        setReactions(prev => [...prev, existingReaction])
        addToast('Грешка при уклањању реакције', 'error')
      }
    } else {
      // Add reaction (optimistic update)
      const tempId = `temp-${Date.now()}`
      const optimisticReaction = {
        id: tempId,
        [targetColumn]: targetId,
        user_id: user.id,
        emoji,
      }
      setReactions(prev => [...prev, optimisticReaction])

      const { data, error } = await supabase
        .from(table)
        .insert({
          [targetColumn]: targetId,
          user_id: user.id,
          emoji,
        })
        .select()
        .single()

      if (error) {
        // Rollback on error
        setReactions(prev => prev.filter(r => r.id !== tempId))
        addToast('Грешка при додавању реакције', 'error')
      } else if (data) {
        // Replace temp with real data (handle race condition with realtime)
        setReactions(prev => {
          const filtered = prev.filter(r => r.id !== tempId)
          if (filtered.some(r => r.id === data.id)) return filtered
          return [...filtered, data]
        })

        if (onAdded) {
          await onAdded(data)
        }
      }
    }
  }

  return { reactions, toggleReaction }
}
