import { useState } from 'react'
import { useAnalytics } from '../../hooks/useAnalytics'
import { getYouTubeEmbedUrl, getYouTubeThumbnail, extractYouTubeId } from '../../lib/youtube'

export default function YouTubePreview({ url, title }) {
  const { trackEvent } = useAnalytics()
  const [showEmbed, setShowEmbed] = useState(false)
  const [embedError, setEmbedError] = useState(false)
  const videoId = extractYouTubeId(url)

  if (!videoId) return null

  const embedUrl = getYouTubeEmbedUrl(url)
  const thumbnailUrl = getYouTubeThumbnail(url, 'hqdefault')

  if (showEmbed) {
    if (embedError) {
      return (
        <div className="relative w-full aspect-video bg-dark-card flex items-center justify-center">
          <div className="text-center p-4">
            <p className="text-gray-400 mb-2">Овај видео не може бити линкован</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline hover:text-gray-300"
            >
              Отвори на YouTube
            </a>
          </div>
        </div>
      )
    }

    return (
      <div className="relative w-full aspect-video bg-black">
        <iframe
          src={`${embedUrl}?autoplay=1`}
          className="absolute inset-0 w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          onError={() => setEmbedError(true)}
        />
      </div>
    )
  }

  return (
    <button
      onClick={() => {
        trackEvent('youtube_play', { video_url: url, title: title || '' })
        setShowEmbed(true)
      }}
      className="relative w-full aspect-video bg-black group cursor-pointer"
    >
      <img
        src={thumbnailUrl}
        alt="Насловна слика видеа"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/30 flex items-center justify-center
                    group-hover:bg-black/40 transition-colors">
        <div className="w-16 h-16 bg-accent-danger rounded-full flex items-center justify-center
                      group-hover:scale-110 transition-transform">
          <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
      </div>
    </button>
  )
}
