import { useRef, useState } from 'react'
import { ImageOff, Trash2, Upload } from 'lucide-react'
import { uploadMediaImage } from '../../../shared/api/apiClient'

export default function ImageUploadField({
  label,
  src,
  alt,
  onChangeSrc,
  onChangeAlt,
  onRequestRemove,
  helperText,
  accept = 'image/*',
  allowedTypes = null,
}) {
  const inputRef = useRef(null)
  const [uploadError, setUploadError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      setIsUploading(true)
      setUploadError('')
      const imageUrl = await uploadMediaImage(file, allowedTypes)
      onChangeSrc(imageUrl)
    } catch (err) {
      setUploadError(err.message || 'Unable to load image.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="adm-field">
      <div className="adm-field-label-row">
        <label className="adm-label">{label}</label>
        {helperText && <span className="adm-field-hint">{helperText}</span>}
      </div>

      <div className="adm-image-box">
        <div className="adm-image-thumb">
          {src ? (
            <img src={src} alt={alt || label} />
          ) : (
            <div className="adm-image-empty">
              <ImageOff size={18} />
              <span>No image</span>
            </div>
          )}
        </div>

        <div className="adm-image-controls">
          <div className="adm-image-actions">
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="adm-btn-secondary"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
            >
              <Upload size={14} />
              <span>
                {isUploading
                  ? 'Uploading...'
                  : src
                    ? 'Replace Image'
                    : 'Upload Image'}
              </span>
            </button>

            {src && (
              <button
                type="button"
                className="adm-btn-ghost-danger"
                onClick={onRequestRemove}
              >
                <Trash2 size={14} />
                <span>Remove</span>
              </button>
            )}
          </div>

          <input
            type="text"
            className="adm-input"
            value={alt}
            onChange={(e) => onChangeAlt(e.target.value)}
            placeholder="Image alt text (accessibility description)"
            aria-label={`${label} alt text`}
          />

          {uploadError && <p className="adm-error-text">{uploadError}</p>}
        </div>
      </div>
    </div>
  )
}
