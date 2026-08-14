import { useEffect, useRef } from 'react'
import EmojiPicker from 'emoji-picker-react'

// Group reactions by emoji -> list of user ids
function groupReactions(reactions) {
  return reactions.reduce((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = []
    }
    acc[reaction.emoji].push(reaction.user_id)
    return acc
  }, {})
}

/**
 * Grouped emoji pills with a count, highlighted when the current user reacted.
 *
 * @param {Array} reactions - Raw reaction rows
 * @param {string} currentUserId - Used to highlight the user's own reactions
 * @param {Function} onToggle - Called with the emoji when a pill is clicked
 * @param {string} [className] - Classes for the wrapper
 * @param {string} [pillClassName] - Extra classes for each pill (spacing)
 * @param {React.ReactNode} [children] - Rendered after the pills (add reaction button)
 */
export function ReactionPills({
  reactions,
  currentUserId,
  onToggle,
  className = '',
  pillClassName = '',
  children,
}) {
  const groupedReactions = groupReactions(reactions)

  return (
    <div className={className}>
      {Object.entries(groupedReactions).map(([emoji, userIds]) => (
        <button
          key={emoji}
          onClick={() => onToggle(emoji)}
          className={`py-0.5 rounded-full text-xs flex items-center transition-colors ${pillClassName}
                    ${userIds.includes(currentUserId)
                      ? 'bg-gray-600 text-white'
                      : 'bg-dark-border text-gray-400 hover:bg-dark-hover'
                    }`}
        >
          <span>{emoji}</span>
          <span>{userIds.length}</span>
        </button>
      ))}
      {children}
    </div>
  )
}

/**
 * Smiley button that opens the emoji picker.
 *
 * @param {Function} onClick
 * @param {string} [className] - Extra classes for the button (padding)
 * @param {string} [iconClassName] - Size classes for the icon
 */
export function AddReactionButton({ onClick, className = '', iconClassName = 'w-4 h-4' }) {
  return (
    <button
      onClick={onClick}
      className={`text-gray-500 hover:text-gray-300 transition-colors ${className}`}
      title="Додај реакцију"
    >
      <svg className={iconClassName} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    </button>
  )
}

/**
 * Emoji picker popup, closes on outside click and after picking an emoji.
 * Render it only while open - the outside click listener lives here.
 *
 * @param {Function} onSelect - Called with the picked emoji
 * @param {Function} onClose
 * @param {string} className - Positioning classes for the popup
 * @param {number} [height=300] - Picker height
 * @param {boolean} [overlay=false] - Render a dimmed full screen overlay behind the picker
 * @param {Object} [ignoreRef] - Ref to an element whose clicks should not close the picker
 */
export function EmojiPickerPopup({
  onSelect,
  onClose,
  className,
  height = 300,
  overlay = false,
  ignoreRef,
}) {
  const popupRef = useRef(null)

  // Close emoji picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ignoreRef?.current && ignoreRef.current.contains(e.target)) return
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose, ignoreRef])

  const handleEmojiClick = (emojiData) => {
    onSelect(emojiData.emoji)
    onClose()
  }

  return (
    <>
      {overlay && (
        <div
          className="fixed inset-0 bg-black/50 z-[100]"
          onClick={onClose}
        />
      )}
      <div ref={popupRef} className={className}>
        <EmojiPicker
          onEmojiClick={handleEmojiClick}
          theme="dark"
          width="100%"
          height={height}
          skinTonesDisabled
          previewConfig={{ showPreview: false }}
        />
      </div>
    </>
  )
}
