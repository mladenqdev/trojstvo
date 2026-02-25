import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useAnalytics } from '../../hooks/useAnalytics'
import { fetchYouTubeTitle, extractYouTubeId } from '../../lib/youtube'

export default function PostForm({ onSuccess }) {
  const { user } = useAuth()
  const { addToast } = useToast()
  const { trackEvent } = useAnalytics()
  const [content, setContent] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [youtubeTitle, setYoutubeTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetchingTitle, setFetchingTitle] = useState(false)
  const [error, setError] = useState('')

  const handleYoutubeBlur = async () => {
    if (!youtubeUrl || !extractYouTubeId(youtubeUrl)) return

    setFetchingTitle(true)
    setError('')
    const title = await fetchYouTubeTitle(youtubeUrl)
    if (title) {
      setYoutubeTitle(title)
    } else {
      setError('Ovaj video ne može biti linkovan. Probaj neki drugi.')
      setYoutubeUrl('')
      setYoutubeTitle('')
    }
    setFetchingTitle(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!content.trim() && !youtubeUrl.trim()) {
      setError('Unesi tekst ili YouTube link')
      return
    }

    if (youtubeUrl && !extractYouTubeId(youtubeUrl)) {
      setError('Nevažeći YouTube link')
      return
    }

    setLoading(true)

    const { data: newPost, error: insertError } = await supabase
      .from('posts')
      .insert({
        user_id: user.id,
        content: content.trim() || null,
        youtube_url: youtubeUrl.trim() || null,
        youtube_title: youtubeTitle || null,
      })
      .select('id')
      .single()

    if (insertError) {
      setError('Greška pri kreiranju objave')
      addToast('Greška pri kreiranju objave', 'error')
    } else {
      // Notify all other users about the new post
      const { data: otherUsers } = await supabase
        .from('users')
        .select('id')
        .neq('id', user.id)

      if (otherUsers && otherUsers.length > 0) {
        const notifications = otherUsers.map(u => ({
          user_id: u.id,
          type: 'new_post',
          reference_id: newPost.id,
          reference_type: 'post',
          from_user_id: user.id,
        }))
        await supabase.from('notifications').insert(notifications)
      }

      trackEvent('post_create', { has_youtube: !!youtubeUrl.trim(), has_text: !!content.trim() })
      setContent('')
      setYoutubeUrl('')
      setYoutubeTitle('')
      addToast('Objava kreirana', 'success')
      onSuccess?.()
    }

    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="bg-dark-card rounded-lg border border-dark-border p-4">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            YouTube link (opciono)
          </label>
          <input
            type="text"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            onBlur={handleYoutubeBlur}
            placeholder="https://youtube.com/watch?v=..."
            className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                     text-white text-base placeholder-gray-500 focus:border-gray-500
                     focus:outline-none"
            disabled={loading}
          />
          {fetchingTitle && (
            <p className="text-sm text-gray-400 mt-1">Učitavam naslov...</p>
          )}
          {youtubeTitle && (
            <div className="mt-2">
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Naslov (možeš izmeniti)
              </label>
              <input
                type="text"
                value={youtubeTitle}
                onChange={(e) => setYoutubeTitle(e.target.value)}
                className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                         text-white text-base focus:border-gray-500 focus:outline-none"
                disabled={loading}
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Tekst (opciono)
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Napiši nešto..."
            rows={3}
            className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                     text-white text-base placeholder-gray-500 focus:border-gray-500
                     focus:outline-none resize-none"
            disabled={loading}
          />
        </div>

        {error && (
          <p className="text-accent-danger text-sm">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading || (!content.trim() && !youtubeUrl.trim())}
          className="w-full py-2 bg-white hover:bg-gray-200
                   text-black font-medium rounded-lg transition-colors
                   disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Objavljujem...' : 'Objavi'}
        </button>
      </div>
    </form>
  )
}
