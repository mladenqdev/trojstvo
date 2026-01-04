/**
 * Extract YouTube video ID from various URL formats
 */
export function extractYouTubeId(url) {
  if (!url) return null

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/ // Direct video ID
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }

  return null
}

/**
 * Fetch YouTube video title using oEmbed API (no API key required)
 */
export async function fetchYouTubeTitle(url) {
  try {
    const videoId = extractYouTubeId(url)
    if (!videoId) return null

    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
    const response = await fetch(oembedUrl)

    if (!response.ok) return null

    const data = await response.json()
    return data.title
  } catch (error) {
    console.error('Failed to fetch YouTube title:', error)
    return null
  }
}

/**
 * Get YouTube thumbnail URL
 */
export function getYouTubeThumbnail(url, quality = 'hqdefault') {
  const videoId = extractYouTubeId(url)
  if (!videoId) return null

  // Quality options: default, mqdefault, hqdefault, sddefault, maxresdefault
  return `https://img.youtube.com/vi/${videoId}/${quality}.jpg`
}

/**
 * Get YouTube embed URL
 */
export function getYouTubeEmbedUrl(url) {
  const videoId = extractYouTubeId(url)
  if (!videoId) return null

  return `https://www.youtube.com/embed/${videoId}`
}
