/**
 * Profile-photo helper shared by the quick-edit modal and Account Settings.
 *
 * Demo storage is localStorage, so the image is downscaled client-side before
 * being stored as a data URL. The same validation runs in both entry points so
 * a bad file cannot take one path while the other accepts it.
 */

export const MAX_AVATAR_MB = 5
export const AVATAR_PX = 256
export const AVATAR_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const AVATAR_ACCEPT = AVATAR_ACCEPTED_TYPES.join(',')

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_ACCEPTED_TYPES.includes(file.type as (typeof AVATAR_ACCEPTED_TYPES)[number])) {
    return 'Choose a JPG, PNG or WebP image.'
  }
  if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
    return `Image size must be ${MAX_AVATAR_MB}MB or smaller.`
  }
  return null
}

/** Guard the persisted value: only a small raster data URL may be stored. */
export function isSafeAvatarDataUrl(value: string): boolean {
  return (
    /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value) &&
    value.length <= 2_500_000
  )
}

export function downscaleAvatarToSquare(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const side = Math.min(image.width, image.height)
      const canvas = document.createElement('canvas')
      canvas.width = AVATAR_PX
      canvas.height = AVATAR_PX
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('Image could not be processed.'))
        return
      }
      ctx.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        0,
        0,
        AVATAR_PX,
        AVATAR_PX,
      )
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Image could not be read. Try another file.'))
    }
    image.src = url
  })
}
