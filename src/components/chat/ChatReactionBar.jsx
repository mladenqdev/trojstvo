import { useState, useRef, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { ReactionPills, AddReactionButton, EmojiPickerPopup } from '../ui/Reactions'

export default function ChatReactionBar({
  reactions,
  onToggleReaction,
  showButton,
  hideReactions,
  isOwn,
  showPicker: externalShowPicker,
  setShowPicker: externalSetShowPicker
}) {
  const { user } = useAuth()
  // Use external state if provided, otherwise internal
  const [internalShowPicker, setInternalShowPicker] = useState(false)
  const showPicker = externalShowPicker !== undefined ? externalShowPicker : internalShowPicker
  const setShowPicker = externalSetShowPicker || setInternalShowPicker

  const wrapperRef = useRef(null)

  const closePicker = useCallback(() => setShowPicker(false), [setShowPicker])

  const hasReactions = reactions.length > 0

  // Don't render anything if no reactions and button not shown
  if (!hasReactions && !showButton && !showPicker) {
    return null
  }

  // If hideReactions is true, only show the button
  if (hideReactions) {
    if (!showButton && !showPicker) return null
    return (
      <div className="relative" ref={wrapperRef}>
        <AddReactionButton
          onClick={() => setShowPicker(!showPicker)}
          className="p-1"
        />
        {showPicker && (
          /* Picker - fixed position, above chat input */
          <EmojiPickerPopup
            className="fixed left-0 right-0 bottom-0 sm:left-auto sm:right-6 sm:bottom-32 sm:w-[320px] z-[101]"
            height={350}
            overlay
            onSelect={onToggleReaction}
            onClose={closePicker}
            ignoreRef={wrapperRef}
          />
        )}
      </div>
    )
  }

  return (
    <ReactionPills
      reactions={reactions}
      currentUserId={user?.id}
      onToggle={onToggleReaction}
      className="flex flex-wrap items-center gap-1 mt-1"
      pillClassName="px-1.5 gap-0.5"
    >
      {/* Add reaction button - only show on hover or when picker is open */}
      {(showButton || showPicker) && (
        <div className="relative inline-block" ref={wrapperRef}>
          <AddReactionButton
            onClick={() => setShowPicker(!showPicker)}
            className="p-0.5"
            iconClassName="w-3.5 h-3.5"
          />

          {/* Emoji picker */}
          {showPicker && (
            <EmojiPickerPopup
              className={`fixed left-2 right-2 bottom-20 sm:absolute sm:bottom-full sm:mb-1 sm:w-[280px] z-50
                ${isOwn ? 'sm:right-0 sm:left-auto' : 'sm:left-0 sm:right-auto'}`}
              onSelect={onToggleReaction}
              onClose={closePicker}
              ignoreRef={wrapperRef}
            />
          )}
        </div>
      )}
    </ReactionPills>
  )
}
