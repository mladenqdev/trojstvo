import { useState } from 'react'
import PhotoGrid from '../components/gallery/PhotoGrid'
import PhotoUpload from '../components/gallery/PhotoUpload'

export default function GalleryPage() {
  const [showUpload, setShowUpload] = useState(false)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Galerija</h1>
        <button
          onClick={() => setShowUpload(!showUpload)}
          className="px-4 py-2 bg-accent-primary hover:bg-accent-secondary
                   text-white text-sm font-medium rounded-lg transition-colors"
        >
          {showUpload ? 'Otkaži' : '+ Dodaj fotografiju'}
        </button>
      </div>

      {showUpload && (
        <PhotoUpload onSuccess={() => setShowUpload(false)} />
      )}

      <PhotoGrid />
    </div>
  )
}
