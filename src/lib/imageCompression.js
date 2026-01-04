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
  } catch (error) {
    console.error('Image compression failed:', error)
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
 * Validate image file
 */
export function validateImage(file) {
  const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  const maxSize = 10 * 1024 * 1024 // 10MB max before compression

  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Nepodržan format slike. Koristi JPG, PNG, GIF ili WebP.' }
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'Slika je prevelika. Maksimalno 10MB.' }
  }

  return { valid: true }
}
