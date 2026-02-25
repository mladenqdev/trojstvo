import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { sr } from 'date-fns/locale'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useAnalytics } from '../../hooks/useAnalytics'
import { supabase } from '../../lib/supabase'

export default function PhotoModal({ photo, photoUrl, onClose }) {
  const { isAdmin } = useAuth()
  const { addToast } = useToast()
  const { trackEvent } = useAnalytics()
  const [editingTimestamp, setEditingTimestamp] = useState(false)
  const [newTimestamp, setNewTimestamp] = useState('')

  // Close on escape
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])

  const handleTimestampSave = async () => {
    if (!newTimestamp) return

    const { error } = await supabase
      .from('photos')
      .update({ created_at: new Date(newTimestamp).toISOString() })
      .eq('id', photo.id)

    if (error) {
      addToast('Greška pri čuvanju datuma', 'error')
    } else {
      setEditingTimestamp(false)
    }
  }

  const isVideo = photo.media_type === 'video'

  const handleDelete = async () => {
    if (!confirm(isVideo ? 'Da li si siguran/na da želiš da obrišeš ovaj video?' : 'Da li si siguran/na da želiš da obrišeš ovu fotografiju?')) return

    // Delete from storage
    await supabase.storage.from('photos').remove([photo.storage_path])
    if (photo.thumbnail_path) {
      await supabase.storage.from('photos').remove([photo.thumbnail_path])
    }

    // Delete from database
    const { error } = await supabase.from('photos').delete().eq('id', photo.id)
    if (error) {
      addToast('Greška pri brisanju', 'error')
      return
    }

    trackEvent('photo_delete', { photo_id: photo.id })
    addToast(isVideo ? 'Video obrisan' : 'Fotografija obrisana', 'success')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white/70 hover:text-white p-2"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Media content */}
        {isVideo ? (
          <video
            src={photoUrl}
            className="w-full h-auto max-h-[80vh] object-contain rounded-lg bg-black"
            controls
            playsInline
          />
        ) : (
          <img
            src={photoUrl}
            alt=""
            className="w-full h-auto max-h-[80vh] object-contain rounded-lg"
          />
        )}

        {/* Info bar */}
        <div className="mt-4 flex items-center justify-between text-sm">
          {editingTimestamp ? (
            <div className="flex items-center gap-2">
              <input
                type="datetime-local"
                value={newTimestamp}
                onChange={(e) => setNewTimestamp(e.target.value)}
                className="px-2 py-1 bg-dark-card border border-dark-border rounded text-white"
              />
              <button
                onClick={handleTimestampSave}
                className="text-accent-success"
              >
                Sačuvaj
              </button>
              <button
                onClick={() => setEditingTimestamp(false)}
                className="text-gray-400"
              >
                Otkaži
              </button>
            </div>
          ) : (
            <span
              className={`text-gray-400 ${isAdmin ? 'cursor-pointer hover:text-gray-300' : ''}`}
              onClick={() => isAdmin && setEditingTimestamp(true)}
            >
              {format(new Date(photo.created_at), 'd. MMMM yyyy.', { locale: sr })}
            </span>
          )}

          {isAdmin && (
            <button
              onClick={handleDelete}
              className="text-accent-danger hover:text-red-400"
            >
              Obriši
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
