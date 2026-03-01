import { useState, useEffect } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { sr } from 'date-fns/locale'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabase'
import { useAnalytics } from '../../hooks/useAnalytics'
import YouTubePreview from './YouTubePreview'
import CommentSection from './CommentSection'

export default function PostCard({ post, initialFavorite = null, onUnfavorite = null, initialShowComments = false }) {
  const { user, isAdmin } = useAuth()
  const { addToast } = useToast()
  const { trackEvent } = useAnalytics()
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(post.youtube_title || '')
  const [editContent, setEditContent] = useState(post.content || '')
  const [editYoutubeUrl, setEditYoutubeUrl] = useState(post.youtube_url || '')
  const [showComments, setShowComments] = useState(initialShowComments)

  // Open comments when navigated from notification
  useEffect(() => {
    if (initialShowComments) setShowComments(true)
  }, [initialShowComments])
  const [editingTimestamp, setEditingTimestamp] = useState(false)
  const [newTimestamp, setNewTimestamp] = useState('')
  const [isFavorite, setIsFavorite] = useState(initialFavorite ?? false)

  // Comment count from parent, with local adjustment for real-time deletes
  const [countAdjustment, setCountAdjustment] = useState(0)
  const parentCount = post.comments?.[0]?.count || 0
  const commentCount = Math.max(0, parentCount + countAdjustment)

  const isOwner = user?.id === post.user_id

  // Sync with initialFavorite when it changes (e.g., after parent fetches favorites)
  useEffect(() => {
    if (initialFavorite !== null && initialFavorite !== undefined) {
      setIsFavorite(initialFavorite)
    }
  }, [initialFavorite])

  const toggleFavorite = async () => {
    if (!user) return

    trackEvent('favorite_toggle', { post_id: post.id, action: isFavorite ? 'remove' : 'add', title: post.youtube_title || post.content?.slice(0, 50) || '' })
    const wasFavorite = isFavorite
    setIsFavorite(!isFavorite)

    if (wasFavorite) {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('post_id', post.id)

      if (error) {
        setIsFavorite(true)
        addToast('Greška pri uklanjanju iz omiljenih', 'error')
      } else {
        onUnfavorite?.(post.id)
      }
    } else {
      const { error } = await supabase
        .from('favorites')
        .insert({ user_id: user.id, post_id: post.id })

      if (error) {
        setIsFavorite(false)
        addToast('Greška pri dodavanju u omiljene', 'error')
      }
    }
  }

  const handleSave = async () => {
    const { error } = await supabase
      .from('posts')
      .update({
        youtube_url: editYoutubeUrl || null,
        youtube_title: editTitle || null,
        content: editContent || null
      })
      .eq('id', post.id)

    if (!error) {
      setIsEditing(false)
      trackEvent('post_edit', { post_id: post.id })
      addToast('Objava sačuvana', 'success')
    } else {
      addToast('Greška pri čuvanju', 'error')
    }
  }

  const handleDelete = async () => {
    if (!confirm('Da li si siguran/na da želiš da obrišeš ovu objavu?')) return

    const { error } = await supabase.from('posts').delete().eq('id', post.id)
    if (!error) {
      trackEvent('post_delete', { post_id: post.id })
      addToast('Objava obrisana', 'success')
    }
  }

  const handleTimestampSave = async () => {
    if (!newTimestamp) return

    const { error } = await supabase
      .from('posts')
      .update({ created_at: new Date(newTimestamp).toISOString() })
      .eq('id', post.id)

    if (!error) {
      setEditingTimestamp(false)
    }
  }

  return (
    <article className="bg-dark-card rounded-lg border border-dark-border overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-dark-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-medium text-white capitalize">{post.user?.name}</span>
          <span className="text-gray-500">·</span>
          {editingTimestamp && isAdmin ? (
            <div className="flex items-center gap-2">
              <input
                type="datetime-local"
                value={newTimestamp}
                onChange={(e) => setNewTimestamp(e.target.value)}
                className="px-2 py-1 bg-dark-bg border border-dark-border rounded text-sm text-white"
              />
              <button onClick={handleTimestampSave} className="text-accent-success text-sm">
                Sačuvaj
              </button>
              <button onClick={() => setEditingTimestamp(false)} className="text-gray-400 text-sm">
                Otkaži
              </button>
            </div>
          ) : (
            <span
              className={`text-sm text-gray-500 ${isAdmin ? 'cursor-pointer hover:text-gray-300' : ''}`}
              onClick={() => isAdmin && setEditingTimestamp(true)}
            >
              {formatDistanceToNow(new Date(post.created_at), {
                addSuffix: true,
                locale: sr,
              })}
            </span>
          )}
        </div>

        {(isOwner || isAdmin) && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="text-sm text-gray-400 hover:text-white"
            >
              Uredi
            </button>
            <button
              onClick={handleDelete}
              className="text-sm text-accent-danger hover:text-red-400"
            >
              Obriši
            </button>
          </div>
        )}
      </div>

      {/* Content/Edit */}
      {isEditing ? (
        <div className="px-4 py-3 space-y-3">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">YouTube URL</label>
            <input
              type="text"
              value={editYoutubeUrl}
              onChange={(e) => setEditYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded
                       text-white text-base focus:border-gray-500 focus:outline-none"
            />
          </div>
          {editYoutubeUrl && (
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Naslov</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Naslov videa..."
                className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded
                         text-white text-base focus:border-gray-500 focus:outline-none"
              />
            </div>
          )}
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Tekst</label>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder="Tekst objave..."
              rows={3}
              className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded
                       text-white text-base focus:border-gray-500 focus:outline-none resize-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="px-3 py-2 bg-white text-black rounded hover:bg-gray-200"
            >
              Sačuvaj
            </button>
            <button
              onClick={() => {
                setIsEditing(false)
                setEditYoutubeUrl(post.youtube_url || '')
                setEditTitle(post.youtube_title || '')
                setEditContent(post.content || '')
              }}
              className="px-3 py-2 text-gray-400 hover:text-white"
            >
              Otkaži
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Text at top */}
          {post.content && (
            <div className="px-4 py-3">
              <p className="text-gray-300 whitespace-pre-wrap">{post.content}</p>
            </div>
          )}
        </>
      )}

      {/* YouTube Preview */}
      {post.youtube_url && !isEditing && (
        <YouTubePreview url={post.youtube_url} title={post.youtube_title} />
      )}

      {/* Title below video */}
      {post.youtube_title && !isEditing && (
        <div className="px-4 py-2">
          <h3 className="font-medium text-white">{post.youtube_title}</h3>
        </div>
      )}

      {/* Footer: Comments toggle + Favorite */}
      <div className="px-4 py-3 border-t border-dark-border flex items-center justify-between">
        <button
          onClick={() => {
            trackEvent('comment_section_toggle', { post_id: post.id, action: showComments ? 'close' : 'open' })
            setShowComments(!showComments)
          }}
          className="text-sm text-gray-400 hover:text-white flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          {commentCount} {commentCount === 1 ? 'komentar' : 'komentara'}
        </button>

        <button
          onClick={toggleFavorite}
          className={`p-1 transition-colors ${
            isFavorite
              ? 'text-red-500 hover:text-red-400'
              : 'text-gray-400 hover:text-white'
          }`}
          title={isFavorite ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
        >
          <svg
            className="w-5 h-5"
            fill={isFavorite ? 'currentColor' : 'none'}
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>
      </div>

      {/* Comments section */}
      {showComments && (
        <CommentSection
          postId={post.id}
          postUserId={post.user_id}
          onCommentDeleted={() => setCountAdjustment(prev => prev - 1)}
          onCountSync={(actualCount) => setCountAdjustment(actualCount - parentCount)}
        />
      )}
    </article>
  )
}
