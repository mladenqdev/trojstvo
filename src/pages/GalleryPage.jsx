import { useState } from 'react'
import { useAnalytics } from '../hooks/useAnalytics'
import PhotoGrid from '../components/gallery/PhotoGrid'
import PhotoUpload from '../components/gallery/PhotoUpload'

export default function GalleryPage() {
  const { trackEvent } = useAnalytics()
  const [showUpload, setShowUpload] = useState(false)
  const [sortOrder, setSortOrder] = useState('oldest')

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="relative">
          <select
            value={sortOrder}
            onChange={(e) => {
              trackEvent('sort_change', { direction: e.target.value, page: 'gallery' })
              setSortOrder(e.target.value)
            }}
            className="appearance-none pl-3 pr-8 py-2 bg-dark-card border border-dark-border rounded-lg
                     text-white text-base sm:text-sm focus:border-gray-500 focus:outline-none cursor-pointer"
          >
            <option value="newest">Најновије</option>
            <option value="oldest">Најстарије</option>
          </select>
          <svg
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        <button
          onClick={() => setShowUpload(!showUpload)}
          className="ml-auto px-4 py-2 bg-white hover:bg-gray-200
                   text-black text-base sm:text-sm font-medium rounded-lg transition-colors"
        >
          {showUpload ? 'Откажи' : '+ Додај'}
        </button>
      </div>

      {showUpload && (
        <PhotoUpload onSuccess={() => setShowUpload(false)} />
      )}

      <PhotoGrid sortOrder={sortOrder} />
    </div>
  )
}
