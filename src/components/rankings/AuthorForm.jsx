import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'

export default function AuthorForm({ author, onClose }) {
  const [name, setName] = useState(author?.name || '')
  const [rank, setRank] = useState(author?.rank || 1)
  const [bio, setBio] = useState(author?.bio || '')
  const [playlistUrl, setPlaylistUrl] = useState(author?.playlist_url || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (author) {
      setName(author.name)
      setRank(author.rank)
      setBio(author.bio || '')
      setPlaylistUrl(author.playlist_url || '')
    }
  }, [author])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('Ime je obavezno')
      return
    }

    setLoading(true)

    const data = {
      name: name.trim(),
      rank: Number(rank),
      bio: bio.trim() || null,
      playlist_url: playlistUrl.trim() || null,
    }

    let result
    if (author) {
      result = await supabase
        .from('authors')
        .update(data)
        .eq('id', author.id)
    } else {
      result = await supabase.from('authors').insert(data)
    }

    if (result.error) {
      setError('Greška pri čuvanju')
      console.error(result.error)
    } else {
      onClose()
    }

    setLoading(false)
  }

  const handleDelete = async () => {
    if (!author) return
    if (!confirm('Da li si siguran/na da želiš da obrišeš ovog autora?')) return

    setLoading(true)
    await supabase.from('authors').delete().eq('id', author.id)
    setLoading(false)
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="bg-dark-card rounded-lg border border-dark-border p-4">
      <h3 className="font-semibold text-white mb-4">
        {author ? 'Uredi autora' : 'Dodaj autora'}
      </h3>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Ime autora
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                       text-white focus:border-accent-primary focus:outline-none"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Rang
            </label>
            <input
              type="number"
              min="1"
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                       text-white focus:border-accent-primary focus:outline-none"
              disabled={loading}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Biografija (opciono)
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                     text-white focus:border-accent-primary focus:outline-none resize-none"
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Best Of Playlist URL (opciono)
          </label>
          <input
            type="url"
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
            placeholder="https://youtube.com/playlist?list=..."
            className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg
                     text-white placeholder-gray-500 focus:border-accent-primary
                     focus:outline-none"
            disabled={loading}
          />
        </div>

        {error && (
          <p className="text-accent-danger text-sm">{error}</p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-2 bg-accent-primary hover:bg-accent-secondary
                     text-white font-medium rounded-lg transition-colors
                     disabled:opacity-50"
          >
            {loading ? 'Čuvam...' : 'Sačuvaj'}
          </button>

          {author && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-4 py-2 bg-accent-danger/20 hover:bg-accent-danger/30
                       text-accent-danger rounded-lg transition-colors disabled:opacity-50"
            >
              Obriši
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
          >
            Otkaži
          </button>
        </div>
      </div>
    </form>
  )
}
