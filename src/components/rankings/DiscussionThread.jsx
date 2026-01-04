import { useState, useEffect } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { sr } from 'date-fns/locale'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

export default function DiscussionThread() {
  const { user } = useAuth()
  const [comments, setComments] = useState([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)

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
          event: 'INSERT',
          schema: 'public',
          table: 'author_comments',
        },
        async (payload) => {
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

    await supabase.from('author_comments').insert({
      user_id: user.id,
      content: content.trim(),
    })

    setContent('')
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
              comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-2">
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
                    </div>
                    <p className="text-sm text-gray-300 whitespace-pre-wrap break-words">
                      {comment.content}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-dark-border flex gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Napiši predlog ili komentar..."
              className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg
                       text-white text-sm placeholder-gray-500 focus:border-accent-primary
                       focus:outline-none"
            />
            <button
              type="submit"
              disabled={!content.trim()}
              className="px-4 py-2 bg-accent-primary hover:bg-accent-secondary
                       text-white text-sm rounded-lg transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Pošalji
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
