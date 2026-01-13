import { useState, useRef } from 'react'

export default function ChatInput({ onSend, onTypingStart, onTypingStop }) {
  const [content, setContent] = useState('')
  const inputRef = useRef(null)
  const typingTimeoutRef = useRef(null)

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

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="relative border-t border-dark-border p-2">
      <form onSubmit={handleSubmit} className="flex gap-2">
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
