import { useState, useEffect, useRef } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { sr } from 'date-fns/locale'
import EmojiPicker from 'emoji-picker-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export default function DiscussionThread() {
  const { user, isAdmin } = useAuth()
  const { addToast } = useToast()
  const [comments, setComments] = useState([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const emojiPickerRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const fetchComments = async () => {
      const { data, error } = await supabase
        .from('author_comments')
        .select(`
          *,
          user:users(name, avatar_url)
        `)
        .order('created_at', { ascending: true })

      if (!error) {
        setComments(data || [])
      }
      setLoading(false)
    }

    fetchComments()

    // Subscribe to changes
    const channel = supabase
      .channel('author_comments')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'author_comments',
        },
        async (payload) => {
          if (payload.eventType === 'DELETE') {
            setComments(prev => prev.filter(c => c.id !== payload.old.id))
            return
          }

          if (payload.eventType === 'INSERT') {
            const { data } = await supabase
              .from('author_comments')
              .select(`
                *,
                user:users(name, avatar_url)
              `)
              .eq('id', payload.new.id)
              .single()

            if (data) {
              setComments(prev => [...prev, data])
            }
          } else if (payload.eventType === 'UPDATE') {
            setComments(prev =>
              prev.map(c => c.id === payload.new.id ? { ...c, ...payload.new } : c)
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!content.trim()) return

    const { error } = await supabase.from('author_comments').insert({
      user_id: user.id,
      content: content.trim(),
    })

    if (error) {
      addToast('Greška pri slanju komentara', 'error')
    } else {
      setContent('')
    }
  }

  const handleEdit = (comment) => {
    setEditingId(comment.id)
    setEditContent(comment.content)
  }

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return

    const { error } = await supabase
      .from('author_comments')
      .update({ content: editContent.trim() })
      .eq('id', editingId)

    if (error) {
      addToast('Greška pri čuvanju', 'error')
    } else {
      setEditingId(null)
      setEditContent('')
    }
  }

  const handleDelete = async (commentId) => {
    if (!confirm('Da li si siguran/na?')) return
    const { error } = await supabase.from('author_comments').delete().eq('id', commentId)
    if (error) {
      addToast('Greška pri brisanju', 'error')
    }
  }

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

  const handleEmojiClick = (emojiData) => {
    setContent(prev => prev + emojiData.emoji)
    setShowEmoji(false)
    inputRef.current?.focus()
  }

  return (
    <div className="bg-dark-card rounded-lg border border-dark-border overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-dark-hover
                 transition-colors text-left"
      >
        <span className="text-gray-300">
          Predlozi i komentari ({comments.length})
        </span>
        <svg
          className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="border-t border-dark-border">
          <div className="max-h-64 overflow-y-auto p-4 space-y-3">
            {loading ? (
              <div className="text-gray-400 text-sm">Učitavanje...</div>
            ) : comments.length === 0 ? (
              <div className="text-gray-400 text-sm">Nema komentara. Budi prvi!</div>
            ) : (
              comments.map((comment) => {
                const isOwner = user?.id === comment.user_id
                const canModify = isOwner || isAdmin

                return (
                  <div key={comment.id} className="flex items-start gap-2 group">
                    <div className="w-6 h-6 bg-dark-border rounded-full flex items-center justify-center
                                  flex-shrink-0">
                      <span className="text-xs text-gray-400 uppercase">
                        {comment.user?.name?.[0]}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white capitalize">
                          {comment.user?.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatDistanceToNow(new Date(comment.created_at), {
                            addSuffix: true,
                            locale: sr,
                          })}
                        </span>
                        {canModify && editingId !== comment.id && (
                          <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex gap-2">
                            <button
                              onClick={() => handleEdit(comment)}
                              className="text-xs text-gray-400 hover:text-white"
                            >
                              Uredi
                            </button>
                            <button
                              onClick={() => handleDelete(comment.id)}
                              className="text-xs text-accent-danger hover:text-red-400"
                            >
                              Obriši
                            </button>
                          </div>
                        )}
                      </div>
                      {editingId === comment.id ? (
                        <div className="flex gap-2 mt-1">
                          <input
                            type="text"
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="flex-1 px-2 py-1 bg-dark-bg border border-dark-border rounded
                                     text-white text-sm focus:border-gray-500 focus:outline-none"
                          />
                          <button
                            onClick={handleSaveEdit}
                            className="px-2 py-1 bg-white text-black text-xs rounded"
                          >
                            Sačuvaj
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 text-gray-400 text-xs"
                          >
                            Otkaži
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-300 whitespace-pre-wrap break-words">
                          {comment.content}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          <div className="relative p-4 border-t border-dark-border">
            {showEmoji && (
              <div ref={emojiPickerRef} className="absolute bottom-full left-4 mb-2 z-10">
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
                onChange={(e) => setContent(e.target.value)}
                placeholder="Napiši predlog ili komentar..."
                className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg
                         text-white text-base placeholder-gray-500 focus:border-gray-500
                         focus:outline-none"
              />
              <button
                type="submit"
                disabled={!content.trim()}
                className="px-4 py-2 bg-white hover:bg-gray-200
                         text-black text-sm rounded-lg transition-colors
                         disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Pošalji
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
