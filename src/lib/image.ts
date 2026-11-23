/** Shrinks a photo (File, Blob or data URL) and returns it as a JPEG data URL. */
export function compressImage(input: Blob | string, maxSide = 1200, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const isString = typeof input === 'string'
    const url = isString ? input : URL.createObjectURL(input)
    const done = () => { if (!isString) URL.revokeObjectURL(url) }
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.round(img.naturalWidth * scale)
      const h = Math.round(img.naturalHeight * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      done()
      if (!ctx) {
        reject(new Error('Canvas not supported'))
        return
      }
      ctx.drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => {
      done()
      reject(new Error('Could not read that image'))
    }
    img.src = url
  })
}
