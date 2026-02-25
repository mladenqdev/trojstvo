import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { useAnalytics } from '../../hooks/useAnalytics'
import { useSupabaseSubscription } from '../../hooks/useSupabaseSubscription'
import PhotoModal from './PhotoModal'

const PHOTOS_PER_PAGE = 18

export default function PhotoGrid({ sortOrder = 'oldest' }) {
  const { trackEvent } = useAnalytics()
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const observerRef = useRef(null)

  const fetchPhotos = useCallback(async (offset = 0, append = false) => {
    if (offset === 0) setLoading(true)
    else setLoadingMore(true)

    const { data, error } = await supabase
      .from('photos')
      .select(`
        *,
        user:users(name)
      `)
      .order('created_at', { ascending: sortOrder === 'oldest' })
      .range(offset, offset + PHOTOS_PER_PAGE - 1)

    if (!error) {
      if (append) {
        setPhotos(prev => [...prev, ...(data || [])])
      } else {
        setPhotos(data || [])
      }
      setHasMore((data || []).length === PHOTOS_PER_PAGE)
    }
    setLoading(false)
    setLoadingMore(false)
  }, [sortOrder])

  // Handle realtime photo changes
  const handlePhotoChange = useCallback(async (payload) => {
    if (payload.eventType === 'DELETE') {
      setPhotos(prev => prev.filter(p => p.id !== payload.old.id))
      return
    }

    if (payload.eventType === 'INSERT') {
      const { data } = await supabase
        .from('photos')
        .select(`*, user:users(name)`)
        .eq('id', payload.new.id)
        .single()

      if (data) {
        // Prepend for newest, append for oldest
        if (sortOrder === 'newest') {
          setPhotos(prev => [data, ...prev])
        } else {
          setPhotos(prev => [...prev, data])
        }
      }
    }
  }, [sortOrder])

  useSupabaseSubscription('photos', {
    table: 'photos',
    onChange: handlePhotoChange,
  }, [handlePhotoChange])

  // Initial fetch
  useEffect(() => {
    fetchPhotos(0, false)
  }, [fetchPhotos])

  // Infinite scroll observer
  const lastPhotoRef = useCallback((node) => {
    if (loading || loadingMore) return

    if (observerRef.current) observerRef.current.disconnect()

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        fetchPhotos(photos.length, true)
      }
    })

    if (node) observerRef.current.observe(node)
  }, [loading, loadingMore, hasMore, photos.length, fetchPhotos])

  const getPhotoUrl = (path) => {
    const { data } = supabase.storage.from('photos').getPublicUrl(path)
    return data.publicUrl
  }

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="aspect-square bg-dark-card animate-pulse rounded-lg" />
        ))}
      </div>
    )
  }

  if (photos.length === 0) {
    return (
      <div className="bg-dark-card rounded-lg p-8 text-center">
        <p className="text-gray-400">Galerija je prazna. Dodaj prvi fajl!</p>
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            ref={index === photos.length - 1 ? lastPhotoRef : null}
            onClick={() => {
              trackEvent('photo_view', { media_type: photo.media_type || 'image' })
              setSelectedPhoto(photo)
            }}
            className="aspect-square bg-dark-card rounded-lg overflow-hidden group relative"
          >
            <img
              src={getPhotoUrl(photo.thumbnail_path || photo.storage_path)}
              alt=""
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
            {photo.media_type === 'video' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-12 h-12 bg-black/60 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
            )}
          </button>
        ))}
      </div>

      {loadingMore && (
        <div className="flex justify-center py-4">
          <div className="w-6 h-6 border-2 border-gray-600 border-t-white rounded-full animate-spin" />
        </div>
      )}

      {selectedPhoto && (
        <PhotoModal
          photo={selectedPhoto}
          photoUrl={getPhotoUrl(selectedPhoto.storage_path)}
          onClose={() => setSelectedPhoto(null)}
        />
      )}
    </>
  )
}
