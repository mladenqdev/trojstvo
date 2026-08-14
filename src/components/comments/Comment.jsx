import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabase'
import { formatRelativeTime } from '../../lib/format'
import { displayName } from '../../lib/users'
import { splitOnMentions } from '../../lib/mentions'
import { useAnalytics } from '../../hooks/useAnalytics'
import Avatar from '../ui/Avatar'
import ReactionBar from './ReactionBar'

export default function Comment({ comment, postId }) {
  const { user, isAdmin } = useAuth()
  const { addToast } = useToast()
  const { trackEvent } = useAnalytics()
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(comment.content)

  const isOwner = user?.id === comment.user_id

  const handleSave = async () => {
    const { error } = await supabase
      .from('comments')
      .update({ content: editContent })
      .eq('id', comment.id)

    if (error) {
      addToast('Грешка при чувању коментара', 'error')
    } else {
      trackEvent('comment_edit', { comment_id: comment.id })
      setIsEditing(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Да ли си сигуран/на?')) return
    const { error } = await supabase.from('comments').delete().eq('id', comment.id)
    if (!error) {
      trackEvent('comment_delete', { comment_id: comment.id })
    }
    if (error) {
      addToast('Грешка при брисању коментара', 'error')
    }
  }

  // Parse mentions in content
  const renderContent = (content) => {
    const parts = splitOnMentions(content)
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return (
          <span key={i} className="text-white font-medium">
            {part}
          </span>
        )
      }
      return part
    })
  }

  return (
    <div className="group">
      <div className="flex items-start gap-3">
        <Avatar user={comment.user} size="md" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-white text-sm capitalize">
              {displayName(comment.user?.name)}
            </span>
            <span className="text-xs text-gray-500">
              {formatRelativeTime(comment.created_at)}
            </span>
            {(isOwner || isAdmin) && (
              <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex gap-2">
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-xs text-gray-400 hover:text-white"
                >
                  Уреди
                </button>
                <button
                  onClick={handleDelete}
                  className="text-xs text-accent-danger hover:text-red-400"
                >
                  Обриши
                </button>
              </div>
            )}
          </div>

          {isEditing ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="flex-1 px-3 py-1 bg-dark-bg border border-dark-border rounded
                         text-white text-base focus:border-gray-500 focus:outline-none"
              />
              <button
                onClick={handleSave}
                className="px-2 py-1 bg-white text-black text-xs rounded"
              >
                Сачувај
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="px-2 py-1 text-gray-400 text-xs"
              >
                Откажи
              </button>
            </div>
          ) : (
            <div>
              <span className="text-gray-300 text-sm whitespace-pre-wrap break-words">
                {renderContent(comment.content)}
              </span>
              <ReactionBar comment={comment} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
