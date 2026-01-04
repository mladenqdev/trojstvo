import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import PhotoModal from './PhotoModal'

export default function PhotoGrid() {
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedPhoto, setSelectedPhoto] = useState(null)

  useEffect(() => {
    const fetchPhotos = async () => {
      const { data, error } = await supabase
        .from('photos')
        .select(`
          *,
          user:users(name)
        `)
        .order('created_at', { ascending: false })

      if (!error) {
        setPhotos(data || [])
      }
      setLoading(false)
    }

    fetchPhotos()

    // Subscribe to changes
    const channel = supabase
      .channel('photos')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'photos',
        },
        () => {
          fetchPhotos()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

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
        <p className="text-gray-400">Nema fotografija. Dodaj prvu!</p>
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {photos.map((photo) => (
          <button
            key={photo.id}
            onClick={() => setSelectedPhoto(photo)}
            className="aspect-square bg-dark-card rounded-lg overflow-hidden group relative"
          >
            <img
              src={getPhotoUrl(photo.thumbnail_path || photo.storage_path)}
              alt=""
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
          </button>
        ))}
      </div>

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
