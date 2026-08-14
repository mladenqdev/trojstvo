import { useState, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useReactions } from '../../hooks/useReactions'
import { ReactionPills, AddReactionButton, EmojiPickerPopup } from '../ui/Reactions'

export default function ReactionBar({ comment }) {
  const { user } = useAuth()
  const [showPicker, setShowPicker] = useState(false)

  // Create notification if reacting to someone else's comment
  const handleReactionAdded = useCallback(async () => {
    if (comment.user_id === user.id) return

    await supabase.from('notifications').insert({
      user_id: comment.user_id,
      type: 'reaction',
      reference_id: comment.id,
      reference_type: 'comment',
      from_user_id: user.id,
    })
  }, [comment.id, comment.user_id, user.id])

  const { reactions, toggleReaction } = useReactions({
    table: 'reactions',
    targetColumn: 'comment_id',
    targetId: comment.id,
    initialReactions: comment.reactions,
    onAdded: handleReactionAdded,
  })

  const closePicker = useCallback(() => setShowPicker(false), [])

  const hasReactions = reactions.length > 0

  return (
    <>
      {/* Add reaction button - inline with comment text */}
      <span className="relative inline-block align-middle ml-1">
        <AddReactionButton
          onClick={() => setShowPicker(!showPicker)}
          className="p-0.5 align-middle"
        />

        {/* Emoji picker - positioned above button */}
        {showPicker && (
          <EmojiPickerPopup
            className="fixed left-2 right-2 bottom-20 sm:absolute sm:left-0 sm:right-auto sm:bottom-full sm:mb-1 z-50"
            onSelect={toggleReaction}
            onClose={closePicker}
          />
        )}
      </span>

      {/* Existing reactions - only show if there are any */}
      {hasReactions && (
        <ReactionPills
          reactions={reactions}
          currentUserId={user.id}
          onToggle={toggleReaction}
          className="flex items-center gap-1 mt-1"
          pillClassName="px-2 gap-1"
        />
      )}
    </>
  )
}
