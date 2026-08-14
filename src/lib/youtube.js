import { supabase } from './supabase'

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
  } catch {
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

/**
 * Extract search query from YouTube search URL
 */
export function extractSearchQuery(url) {
  if (!url) return null

  try {
    const urlObj = new URL(url)
    if (urlObj.hostname.includes("youtube.com") && urlObj.pathname === "/results") {
      return urlObj.searchParams.get("search_query")
    }
  } catch {
    return null
  }

  return null
}

/**
 * Check if a YouTube video exists using oEmbed (free, no API key needed)
 */
export async function checkVideoExists(videoId) {
  if (!videoId) return false

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
    const response = await fetch(oembedUrl)
    return response.ok
  } catch {
    return false
  }
}

/**
 * Search YouTube and return up to 10 video IDs
 * Requires VITE_YOUTUBE_API_KEY env variable
 */
export async function searchYouTubeVideoIds(query) {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY
  if (!apiKey || !query) return []

  try {
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=10&key=${apiKey}`
    const response = await fetch(url)

    if (!response.ok) {
      console.error("YouTube API error:", response.status)
      return []
    }

    const data = await response.json()
    if (data.items && data.items.length > 0) {
      return data.items.map(item => item.id.videoId)
    }
  } catch (err) {
    console.error("YouTube search error:", err)
  }

  return []
}

/**
 * Get cached video IDs for a search query
 */
export async function getCachedVideoIds(searchQuery) {
  try {
    const { data } = await supabase
      .from('youtube_search_cache')
      .select('video_ids')
      .eq('search_query', searchQuery)
      .maybeSingle()

    return data?.video_ids || null
  } catch {
    return null
  }
}

/**
 * Cache video IDs for a search query
 */
export async function cacheVideoIds(searchQuery, videoIds) {
  try {
    await supabase
      .from('youtube_search_cache')
      .upsert({
        search_query: searchQuery,
        video_ids: videoIds,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'search_query'
      })
  } catch (err) {
    console.error("Cache error:", err)
  }
}

/**
 * Get a valid video ID from URL with caching and fallback
 * Returns { videoId, fromCache, apiCalled }
 */
export async function getValidVideoIdFromUrl(url) {
  // First try to extract direct video ID
  const directId = extractYouTubeId(url)
  if (directId) {
    return { videoId: directId, fromCache: false, apiCalled: false }
  }

  // If not a direct video URL, check if it's a search URL
  const searchQuery = extractSearchQuery(url)
  if (!searchQuery) {
    return { videoId: null, fromCache: false, apiCalled: false }
  }

  // Check cache first
  let videoIds = await getCachedVideoIds(searchQuery)
  let apiCalled = false

  // If no cache, fetch from API and cache results
  if (!videoIds || videoIds.length === 0) {
    videoIds = await searchYouTubeVideoIds(searchQuery)
    apiCalled = true

    if (videoIds.length > 0) {
      await cacheVideoIds(searchQuery, videoIds)
    }
  }

  // Try each cached video ID until we find one that works
  // If first 5 fail, refresh cache from API
  const REFRESH_THRESHOLD = 5
  let failedCount = 0

  for (const videoId of videoIds) {
    const exists = await checkVideoExists(videoId)
    if (exists) {
      return { videoId, fromCache: !apiCalled, apiCalled }
    }
    failedCount++

    // If first 5 cached videos failed and we haven't called API yet, refresh cache
    if (failedCount >= REFRESH_THRESHOLD && !apiCalled) {
      const freshVideoIds = await searchYouTubeVideoIds(searchQuery)
      apiCalled = true

      if (freshVideoIds.length > 0) {
        await cacheVideoIds(searchQuery, freshVideoIds)

        // Try fresh results
        for (const freshId of freshVideoIds) {
          const freshExists = await checkVideoExists(freshId)
          if (freshExists) {
            return { videoId: freshId, fromCache: false, apiCalled: true }
          }
        }
      }
      // All fresh results also failed
      return { videoId: null, fromCache: false, apiCalled: true }
    }
  }

  // All cached videos failed but we had less than REFRESH_THRESHOLD, try API
  if (!apiCalled && videoIds.length > 0) {
    const freshVideoIds = await searchYouTubeVideoIds(searchQuery)
    if (freshVideoIds.length > 0) {
      await cacheVideoIds(searchQuery, freshVideoIds)

      for (const videoId of freshVideoIds) {
        const exists = await checkVideoExists(videoId)
        if (exists) {
          return { videoId, fromCache: false, apiCalled: true }
        }
      }
    }
    return { videoId: null, fromCache: false, apiCalled: true }
  }

  return { videoId: null, fromCache: false, apiCalled }
}

/**
 * YouTube OAuth - Get access token using Google Identity Services
 */
export function getYouTubeAccessToken() {
  return new Promise((resolve, reject) => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!clientId) {
      reject(new Error('Google Client ID not configured'))
      return
    }

    const tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/youtube',
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error))
        } else {
          resolve(response.access_token)
        }
      },
      // Without this, closing the Google popup leaves the promise pending
      // forever and the calling UI hangs
      error_callback: (err) => {
        reject(new Error(
          err?.type === 'popup_closed'
            ? 'Пријава на Google је отказана.'
            : 'Google прозор није могао да се отвори.'
        ))
      },
    })

    tokenClient.requestAccessToken()
  })
}

/**
 * Create a YouTube playlist and add videos to it
 */
export async function createYouTubePlaylist(accessToken, title, videoIds, onProgress) {
  // Create the playlist
  const createResponse = await fetch(
    'https://www.googleapis.com/youtube/v3/playlists?part=snippet,status',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        snippet: {
          title: title,
          description: 'Креирана са Тројство апликацијом',
        },
        status: {
          privacyStatus: 'unlisted', // Can be 'public', 'private', or 'unlisted'
        },
      }),
    }
  )

  if (!createResponse.ok) {
    const error = await createResponse.json()
    throw new Error(error.error?.message || 'Failed to create playlist')
  }

  const playlist = await createResponse.json()
  const playlistId = playlist.id

  // Add videos to playlist
  let added = 0
  let failed = 0

  for (let i = 0; i < videoIds.length; i++) {
    try {
      const addResponse = await fetch(
        'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            snippet: {
              playlistId: playlistId,
              resourceId: {
                kind: 'youtube#video',
                videoId: videoIds[i],
              },
            },
          }),
        }
      )

      if (addResponse.ok) {
        added++
      } else {
        failed++
      }
    } catch {
      failed++
    }

    if (onProgress) {
      onProgress({ current: i + 1, total: videoIds.length, added, failed })
    }
  }

  return {
    playlistId,
    playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
    added,
    failed,
  }
}
