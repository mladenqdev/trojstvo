import { useState, useRef, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useAnalytics } from '../../hooks/useAnalytics'
import { compressImage, createThumbnail, validateMedia, isVideoFile, createVideoThumbnail } from '../../lib/imageCompression'

export default function PhotoUpload({ onSuccess }) {
  const { user } = useAuth()
  const { trackEvent } = useAnalytics()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [mediaType, setMediaType] = useState('image')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    const validation = validateMedia(selectedFile)
    if (!validation.valid) {
      setError(validation.error)
      return
    }

    // Revoke old preview URL if exists
    if (preview) URL.revokeObjectURL(preview)

    setFile(selectedFile)
    setMediaType(validation.mediaType)
    setError('')

    // Create preview
    const previewUrl = URL.createObjectURL(selectedFile)
    setPreview(previewUrl)
  }

  const handleUpload = async () => {
    if (!file || !user) return

    setLoading(true)
    setError('')

    try {
      const timestamp = Date.now()
      const isVideo = mediaType === 'video'
      let mainFile = file
      let thumbnail = null
      let mainPath = ''
      let thumbPath = ''

      if (isVideo) {
        // Video: no compression, generate thumbnail from frame
        setProgress('Kreiranje thumbnail-a...')
        thumbnail = await createVideoThumbnail(file)

        const ext = file.name.split('.').pop()?.toLowerCase() || 'mp4'
        mainPath = `${user.id}/${timestamp}.${ext}`
        thumbPath = `${user.id}/${timestamp}_thumb.jpg`
      } else {
        // Image: compress and create thumbnail
        setProgress('Kompresovanje slike...')
        mainFile = await compressImage(file)

        setProgress('Kreiranje thumbnail-a...')
        thumbnail = await createThumbnail(file)

        mainPath = `${user.id}/${timestamp}.jpg`
        thumbPath = `${user.id}/${timestamp}_thumb.jpg`
      }

      // Upload main file
      setProgress(isVideo ? 'Upload videa...' : 'Upload slike...')
      const { error: mainError } = await supabase.storage
        .from('photos')
        .upload(mainPath, mainFile, {
          contentType: isVideo ? file.type : 'image/jpeg',
        })

      if (mainError) throw mainError

      // Upload thumbnail
      setProgress('Upload thumbnail-a...')
      const { error: thumbError } = await supabase.storage
        .from('photos')
        .upload(thumbPath, thumbnail, {
          contentType: 'image/jpeg',
        })

      // Create database record
      setProgress('Čuvanje...')
      const { error: dbError } = await supabase.from('photos').insert({
        user_id: user.id,
        storage_path: mainPath,
        thumbnail_path: thumbError ? null : thumbPath,
        media_type: mediaType,
      })

      if (dbError) throw dbError

      trackEvent('photo_upload', { media_type: mediaType })

      // Cleanup preview URL
      if (preview) URL.revokeObjectURL(preview)

      setFile(null)
      setPreview(null)
      setMediaType('image')
      setProgress('')
      onSuccess?.()
    } catch {
      setError('Greška pri uploadu. Pokušaj ponovo.')
    } finally {
      setLoading(false)
      setProgress('')
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const droppedFile = e.dataTransfer.files?.[0]
    if (droppedFile) {
      const validation = validateMedia(droppedFile)
      if (!validation.valid) {
        setError(validation.error)
        return
      }

      // Revoke old preview URL if exists
      if (preview) URL.revokeObjectURL(preview)

      setFile(droppedFile)
      setMediaType(validation.mediaType)
      setError('')

      const previewUrl = URL.createObjectURL(droppedFile)
      setPreview(previewUrl)
    }
  }

  return (
    <div className="bg-dark-card rounded-lg border border-dark-border p-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!preview ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-dark-border rounded-lg p-8 text-center
                   cursor-pointer hover:border-gray-500 transition-colors"
        >
          <svg className="w-12 h-12 mx-auto text-gray-500 mb-3" fill="none" stroke="currentColor"
            viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-400 mb-1">Klikni ili prevuci fajl ovde</p>
          <p className="text-gray-500 text-sm">Slike (max 10MB) ili video (max 25MB)</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
            {mediaType === 'video' ? (
              <video
                src={preview}
                className="w-full h-full object-contain"
                controls
                muted
              />
            ) : (
              <img
                src={preview}
                alt="Preview"
                className="w-full h-full object-contain"
              />
            )}
          </div>

          {error && (
            <p className="text-accent-danger text-sm">{error}</p>
          )}

          {progress && (
            <p className="text-gray-400 text-sm">{progress}</p>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleUpload}
              disabled={loading}
              className="flex-1 py-2 bg-white hover:bg-gray-200
                       text-black font-medium rounded-lg transition-colors
                       disabled:opacity-50"
            >
              {loading ? 'Upload...' : mediaType === 'video' ? 'Dodaj video' : 'Dodaj fotografiju'}
            </button>

            <button
              onClick={() => {
                if (preview) URL.revokeObjectURL(preview)
                setFile(null)
                setPreview(null)
                setMediaType('image')
                setError('')
              }}
              disabled={loading}
              className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              Otkaži
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
