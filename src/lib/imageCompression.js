import imageCompression from 'browser-image-compression'

/**
 * Compress image before upload to save storage space
 */
export async function compressImage(file, options = {}) {
  const defaultOptions = {
    maxSizeMB: 0.5,           // Max file size in MB
    maxWidthOrHeight: 1920,   // Max dimension
    useWebWorker: true,
    fileType: 'image/jpeg',   // Convert to JPEG for better compression
    initialQuality: 0.8,
  }

  const mergedOptions = { ...defaultOptions, ...options }

  try {
    const compressedFile = await imageCompression(file, mergedOptions)
    return compressedFile
  } catch {
    // Return original file if compression fails
    return file
  }
}

/**
 * Create thumbnail version of image
 */
export async function createThumbnail(file) {
  return compressImage(file, {
    maxSizeMB: 0.1,
    maxWidthOrHeight: 400,
    initialQuality: 0.7,
  })
}

/**
 * Validate media file (image or video)
 */
export function validateMedia(file) {
  const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  const videoTypes = ['video/mp4', 'video/webm', 'video/quicktime']
  const maxImageSize = 10 * 1024 * 1024 // 10MB
  const maxVideoSize = 25 * 1024 * 1024 // 25MB

  const isImage = imageTypes.includes(file.type)
  const isVideo = videoTypes.includes(file.type)

  if (!isImage && !isVideo) {
    return { valid: false, error: 'Неподржан формат. Користи JPG, PNG, GIF, WebP, MP4 или WebM.' }
  }

  if (isImage && file.size > maxImageSize) {
    return { valid: false, error: 'Слика је превелика. Максимално 10MB.' }
  }

  if (isVideo && file.size > maxVideoSize) {
    return { valid: false, error: 'Видео је превелик. Максимално 25MB.' }
  }

  return { valid: true, mediaType: isVideo ? 'video' : 'image' }
}

/**
 * Generate thumbnail from video file
 * Captures a frame at 1 second (or 0 if video is shorter)
 */
export function createVideoThumbnail(file) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true

    video.onloadedmetadata = () => {
      // Seek to 1 second or 10% of duration, whichever is smaller
      video.currentTime = Math.min(1, video.duration * 0.1)
    }

    video.onseeked = () => {
      // Set canvas size (max 400px for thumbnail)
      const maxSize = 400
      const scale = Math.min(maxSize / video.videoWidth, maxSize / video.videoHeight)
      canvas.width = video.videoWidth * scale
      canvas.height = video.videoHeight * scale

      // Draw frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      // Convert to blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Failed to create thumbnail blob'))
          }
          // Cleanup
          URL.revokeObjectURL(video.src)
        },
        'image/jpeg',
        0.7
      )
    }

    video.onerror = () => {
      URL.revokeObjectURL(video.src)
      reject(new Error('Failed to load video'))
    }

    video.src = URL.createObjectURL(file)
  })
}
