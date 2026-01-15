import { useState, useRef, useEffect } from 'react'
import EmojiPicker from 'emoji-picker-react'
import { useAuth } from '../../context/AuthContext'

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

  const emojiPickerRef = useRef(null)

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
  }, [showPicker, setShowPicker])

  // Group reactions by emoji
  const groupedReactions = reactions.reduce((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = []
    }
    acc[reaction.emoji].push(reaction.user_id)
    return acc
  }, {})

  const handleEmojiClick = (emojiData) => {
    onToggleReaction(emojiData.emoji)
    setShowPicker(false)
  }

  const hasReactions = Object.keys(groupedReactions).length > 0

  // Don't render anything if no reactions and button not shown
  if (!hasReactions && !showButton && !showPicker) {
    return null
  }

  // If hideReactions is true, only show the button
  if (hideReactions) {
    if (!showButton && !showPicker) return null
    return (
      <div className="relative" ref={emojiPickerRef}>
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
          title="Dodaj reakciju"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        {showPicker && (
          <>
            {/* Overlay */}
            <div
              className="fixed inset-0 bg-black/50 z-[100]"
              onClick={() => setShowPicker(false)}
            />
            {/* Picker - fixed position, above chat input */}
            <div className="fixed left-0 right-0 bottom-0 sm:left-auto sm:right-6 sm:bottom-32 sm:w-[320px] z-[101]">
              <EmojiPicker
                onEmojiClick={handleEmojiClick}
                theme="dark"
                width="100%"
                height={350}
                skinTonesDisabled
                previewConfig={{ showPreview: false }}
              />
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-1 mt-1">
      {/* Existing reactions */}
      {Object.entries(groupedReactions).map(([emoji, userIds]) => (
        <button
          key={emoji}
          onClick={() => onToggleReaction(emoji)}
          className={`px-1.5 py-0.5 rounded-full text-xs flex items-center gap-0.5 transition-colors
                    ${userIds.includes(user?.id)
                      ? 'bg-gray-600 text-white'
                      : 'bg-dark-border text-gray-400 hover:bg-dark-hover'
                    }`}
        >
          <span>{emoji}</span>
          <span>{userIds.length}</span>
        </button>
      ))}

      {/* Add reaction button - only show on hover or when picker is open */}
      {(showButton || showPicker) && (
        <div className="relative inline-block" ref={emojiPickerRef}>
          <button
            onClick={() => setShowPicker(!showPicker)}
            className="p-0.5 text-gray-500 hover:text-gray-300 transition-colors"
            title="Dodaj reakciju"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

          {/* Emoji picker */}
          {showPicker && (
            <div
              className={`fixed left-2 right-2 bottom-20 sm:absolute sm:bottom-full sm:mb-1 sm:w-[280px] z-50
                ${isOwn ? 'sm:right-0 sm:left-auto' : 'sm:left-0 sm:right-auto'}`}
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
        </div>
      )}
    </div>
  )
}
