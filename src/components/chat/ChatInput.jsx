import { useState, useRef, useEffect } from 'react'
import EmojiPicker from 'emoji-picker-react'

export default function ChatInput({ onSend, onTypingStart, onTypingStop }) {
  const [content, setContent] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const inputRef = useRef(null)
  const emojiPickerRef = useRef(null)
  const typingTimeoutRef = useRef(null)

  // Close emoji picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target)) {
        setShowEmoji(false)
      }
    }

    if (showEmoji) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showEmoji])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!content.trim()) return

    // Stop typing indicator when sending
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = null
    }
    onTypingStop?.()

    onSend(content)
    setContent('')
  }

  const handleInputChange = (e) => {
    const value = e.target.value
    setContent(value)

    // Notify typing started
    if (value.trim()) {
      onTypingStart?.()

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }

      // Set timeout to stop typing after 2 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        onTypingStop?.()
        typingTimeoutRef.current = null
      }, 2000)
    } else {
      // Empty input - stop typing
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
        typingTimeoutRef.current = null
      }
      onTypingStop?.()
    }
  }

  const handleEmojiClick = (emojiData) => {
    setContent(prev => prev + emojiData.emoji)
    setShowEmoji(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="relative border-t border-dark-border p-3">
      {showEmoji && (
        <div ref={emojiPickerRef} className="absolute bottom-full right-0 mb-2">
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            theme="dark"
            width={300}
            height={350}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <button
          type="button"
          onClick={() => setShowEmoji(!showEmoji)}
          className="hidden sm:block p-2 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>

        <input
          ref={inputRef}
          type="text"
          value={content}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="Napiši poruku..."
          className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg
                   text-white text-base placeholder-gray-500 focus:border-gray-500
                   focus:outline-none"
        />

        <button
          type="submit"
          disabled={!content.trim()}
          className="p-2 text-gray-400 hover:text-white
                   disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </form>
    </div>
  )
}
