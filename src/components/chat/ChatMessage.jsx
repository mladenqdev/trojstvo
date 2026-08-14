import { useState } from 'react'
import { formatRelativeTime } from '../../lib/format'
import { displayName } from '../../lib/users'
import { useReactions } from '../../hooks/useReactions'
import ChatReactionBar from './ChatReactionBar'

export default function ChatMessage({ message, isOwn }) {
  const [isHovered, setIsHovered] = useState(false)
  const [showPicker, setShowPicker] = useState(false)

  const { reactions, toggleReaction } = useReactions({
    table: 'chat_reactions',
    targetColumn: 'message_id',
    targetId: message.id,
    initialReactions: message.reactions,
    channelName: `chat-reactions-${message.id}`,
  })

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
            {displayName(message.user?.name)}
          </p>
        )}
        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        <div className={`flex items-center gap-2 mt-1 ${isOwn ? 'justify-end' : ''}`}>
          <span className={`text-xs ${isOwn ? 'text-white/60' : 'text-gray-500'}`}>
            {formatRelativeTime(message.created_at)}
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
